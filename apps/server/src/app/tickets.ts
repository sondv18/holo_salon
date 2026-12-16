// SPDX-License-Identifier: GPL-3.0-or-later
// Phiếu dịch vụ: chỉ tạo khi đã cắt xong; lưu phiếu thì tự xoay tua (docs/02-dac-ta.md mục 2–3).
import type { z } from 'zod';
import {
  PAY_METHODS,
  lineCommission,
  roleCan,
  splitDiscount,
  type PayMethod,
  type TicketCancelInput,
  type TicketDayDto,
  type TicketDto,
  type TicketEditInput,
  type TicketInput,
  type TicketSaveResultDto,
} from '@sl/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, conflict, forbidden, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { countTurn, getPolicy, undoTurn } from './rotation.ts';
import { shopDay } from './shop.ts';
import { assertOpen } from './payroll.ts';

type Body = Omit<z.infer<typeof TicketInput>, 'clientKey'>;

interface Priced {
  lines: { serviceId: string; name: string; price: number; qty: number; staffId: string; amount: number; discountShare: number; commission: number }[];
  subtotal: number;
  discount: number;
  total: number;
  tips: { staffId: string; amount: number }[];
  tipTotal: number;
}

/** Kiểm tra và tính tiền một phiếu: giá, giảm giá, hoa hồng, thanh toán (PH-02 đến PH-05). */
function price(ctx: AppContext, actor: Actor, b: Body, editing: boolean): Priced {
  const staff = (id: string) => {
    const s = ctx.db.get<Row>('SELECT id, name, active, is_barber FROM staff WHERE id = ?', id);
    if (!s) throw notFound('Thợ');
    if (!s.is_barber && !editing) throw badRequest(`${s.name} không phải thợ`);
    if (!s.active && !editing) throw badRequest(`${s.name} đã nghỉ việc`);
    return s;
  };
  staff(b.mainStaffId);
  const canPrice = roleCan(actor.role, 'ticket.price');
  const raw = b.lines.map((l) => {
    const sv = ctx.db.get<Row>('SELECT * FROM services WHERE id = ?', l.serviceId);
    if (!sv) throw notFound('Dịch vụ');
    if (!sv.active && !editing) throw badRequest(`Dịch vụ ${sv.name} đã ngừng`);
    const p = l.price ?? (sv.price as number);
    if (p !== sv.price && !canPrice) throw forbidden('Bạn không có quyền sửa giá trên phiếu');
    const staffId = l.staffId || b.mainStaffId;
    staff(staffId);
    return { sv, price: p, qty: l.qty, staffId, amount: p * l.qty };
  });
  const subtotal = raw.reduce((a, x) => a + x.amount, 0);
  if (b.discount > 0 && !canPrice) throw forbidden('Bạn không có quyền giảm giá');
  if (b.discount > subtotal) throw badRequest('Giảm giá lớn hơn tiền dịch vụ');
  const total = subtotal - b.discount;
  // TC-03: tip theo thợ, gộp nếu trùng thợ; khách trả tổng phiếu + tip (PH-04)
  const tipMap = new Map<string, number>();
  for (const tp of b.tips.filter((x) => x.amount > 0)) {
    staff(tp.staffId);
    tipMap.set(tp.staffId, (tipMap.get(tp.staffId) ?? 0) + tp.amount);
  }
  const tips = [...tipMap].map(([staffId, amount]) => ({ staffId, amount }));
  const tipTotal = tips.reduce((a, x) => a + x.amount, 0);
  const paid = b.payments.reduce((a, x) => a + x.amount, 0);
  if (paid !== total + tipTotal) throw badRequest(tipTotal ? 'Tiền thanh toán phải bằng tổng phiếu cộng tip' : 'Tiền thanh toán phải bằng tổng phiếu');
  if (b.customerId && !ctx.db.get('SELECT 1 FROM customers WHERE id = ?', b.customerId)) throw notFound('Khách hàng');
  // TC-01: mức hoa hồng riêng của thợ cho dịch vụ (nếu có) ghi đè mức chung
  const rate = (staffId: string, sv: Row) =>
    ctx.db.get<Row>('SELECT kind, value FROM staff_service_rates WHERE staff_id = ? AND service_id = ?', staffId, sv.id) ?? { kind: sv.commission_kind, value: sv.commission_value };
  const shares = splitDiscount(
    raw.map((x) => x.amount),
    b.discount,
  );
  return {
    lines: raw.map((x, i) => ({
      serviceId: x.sv.id,
      name: x.sv.name,
      price: x.price,
      qty: x.qty,
      staffId: x.staffId,
      amount: x.amount,
      discountShare: shares[i]!,
      commission: (() => {
        const r = rate(x.staffId, x.sv);
        return lineCommission(r.kind, r.value, x.amount - shares[i]!, x.qty);
      })(),
    })),
    subtotal,
    discount: b.discount,
    total,
    tips,
    tipTotal,
  };
}

function writeLinesAndPayments(ctx: AppContext, ticketId: string, p: Priced, b: Body): void {
  ctx.db.run('DELETE FROM ticket_lines WHERE ticket_id = ?', ticketId);
  ctx.db.run('DELETE FROM payments WHERE ticket_id = ?', ticketId);
  ctx.db.run('DELETE FROM ticket_tips WHERE ticket_id = ?', ticketId);
  for (const tp of p.tips) ctx.db.run('INSERT INTO ticket_tips(id, ticket_id, staff_id, amount) VALUES (?,?,?,?)', uuidv7(), ticketId, tp.staffId, tp.amount);
  p.lines.forEach((l, i) =>
    ctx.db.run(
      'INSERT INTO ticket_lines(id, ticket_id, service_id, name, price, qty, staff_id, amount, discount_share, commission, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      uuidv7(),
      ticketId,
      l.serviceId,
      l.name,
      l.price,
      l.qty,
      l.staffId,
      l.amount,
      l.discountShare,
      l.commission,
      i,
    ),
  );
  for (const pm of b.payments.filter((x) => x.amount > 0 || b.payments.length === 1)) {
    ctx.db.run('INSERT INTO payments(id, ticket_id, method, amount) VALUES (?,?,?,?)', uuidv7(), ticketId, pm.method, pm.amount);
  }
}

/** Mã phiếu tăng theo ngày: HD-yyMMdd-001 (PH-06). */
function nextCode(ctx: AppContext, day: string): string {
  const prefix = `HD-${day.slice(2, 4)}${day.slice(5, 7)}${day.slice(8, 10)}-`;
  const last = ctx.db.get<Row>('SELECT code FROM tickets WHERE code LIKE ? ORDER BY code DESC LIMIT 1', prefix + '%');
  const n = last ? Number(String(last.code).slice(prefix.length)) + 1 : 1;
  return prefix + String(n).padStart(3, '0');
}

export function getTicket(ctx: AppContext, actor: Actor, id: string): TicketDto {
  requirePerm(actor, 'ticket.create');
  const r = ctx.db.get<Row>('SELECT * FROM tickets WHERE id = ?', id);
  if (!r) throw notFound('Phiếu');
  return toDtos(ctx, [r])[0]!;
}

function toDtos(ctx: AppContext, rows: Row[]): TicketDto[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as string);
  const ph = ids.map(() => '?').join(',');
  const names = new Map(ctx.db.all<Row>('SELECT id, name FROM staff').map((s) => [s.id as string, s.name as string]));
  const users = new Map(ctx.db.all<Row>('SELECT id, full_name FROM users').map((u) => [u.id as string, u.full_name as string]));
  const lines = ctx.db.all<Row>(`SELECT * FROM ticket_lines WHERE ticket_id IN (${ph}) ORDER BY sort`, ...ids);
  const pays = ctx.db.all<Row>(`SELECT * FROM payments WHERE ticket_id IN (${ph})`, ...ids);
  const tips = ctx.db.all<Row>(`SELECT * FROM ticket_tips WHERE ticket_id IN (${ph})`, ...ids);
  const cids = [...new Set(rows.map((r) => r.customer_id).filter(Boolean))] as string[];
  const custs = new Map(cids.length ? ctx.db.all<Row>(`SELECT id, name, phone FROM customers WHERE id IN (${cids.map(() => '?').join(',')})`, ...cids).map((c) => [c.id as string, c]) : []);
  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    day: r.day,
    mainStaffId: r.main_staff_id,
    mainStaffName: names.get(r.main_staff_id) ?? '',
    designated: !!r.designated,
    countedTurn: !!r.counted_turn,
    subtotal: r.subtotal,
    discount: r.discount,
    total: r.total,
    status: r.status,
    note: r.note,
    lines: lines
      .filter((l) => l.ticket_id === r.id)
      .map((l) => ({
        serviceId: l.service_id,
        name: l.name,
        price: l.price,
        qty: l.qty,
        staffId: l.staff_id,
        staffName: names.get(l.staff_id) ?? '',
        amount: l.amount,
        commission: l.commission,
      })),
    payments: pays.filter((p) => p.ticket_id === r.id).map((p) => ({ method: p.method as PayMethod, amount: p.amount })),
    tips: tips.filter((x) => x.ticket_id === r.id).map((x) => ({ staffId: x.staff_id, staffName: names.get(x.staff_id) ?? '', amount: x.amount })),
    tipTotal: r.tip_total,
    customerId: r.customer_id,
    customerName: r.customer_id ? (custs.get(r.customer_id)?.name ?? null) : null,
    customerPhone: r.customer_id ? (custs.get(r.customer_id)?.phone ?? null) : null,
    createdBy: r.created_by ? (users.get(r.created_by) ?? null) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    cancelReason: r.cancel_reason,
  }));
}

export function createTicket(ctx: AppContext, actor: Actor, i: z.infer<typeof TicketInput>): TicketSaveResultDto {
  requirePerm(actor, 'ticket.create');
  // PH-07: bấm Lưu hai lần (hoặc mạng gửi lại) không tạo phiếu thứ hai
  const dup = ctx.db.get<Row>('SELECT * FROM tickets WHERE client_key = ?', i.clientKey);
  if (dup) return { ticket: toDtos(ctx, [dup])[0]!, rotation: { moved: false, refunded: null, note: 'Phiếu này đã được lưu trước đó' } };
  const p = price(ctx, actor, i, false);
  const counted = !i.designated || getPolicy(ctx).designatedCounts;
  const id = uuidv7();
  const now = ctx.now();
  ctx.db.tx(() => {
    const day = shopDay(ctx, now);
    assertOpen(ctx, day);
    ctx.db.run(
      `INSERT INTO tickets(id, code, day, main_staff_id, designated, counted_turn, subtotal, discount, total, tip_total, customer_id, status, note, client_key, created_by, created_at, updated_by, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'done',?,?,?,?,?,?)`,
      id,
      nextCode(ctx, day),
      day,
      i.mainStaffId,
      i.designated ? 1 : 0,
      counted ? 1 : 0,
      p.subtotal,
      p.discount,
      p.total,
      p.tipTotal,
      i.customerId,
      i.note,
      i.clientKey,
      actor.userId,
      now,
      actor.userId,
      now,
    );
    writeLinesAndPayments(ctx, id, p, i);
    // XT-01, XT-02, XT-03: chỉ thợ chính, một lần cho mỗi phiếu
    if (counted) countTurn(ctx, actor, i.mainStaffId, id);
    ctx.audit(actor, 'ticket.create', 'ticket', id, { total: p.total, staff: i.mainStaffId, designated: i.designated });
  });
  ctx.notify('tickets', 'rotation');
  return {
    ticket: getTicket(ctx, actor, id),
    rotation: { moved: counted, refunded: null, note: counted ? null : 'Khách chỉ định: không tính lượt theo cài đặt của quán' },
  };
}

/** PH-08, XT-10, XT-11: sửa phiếu. Chỉ khi đổi thợ chính hoặc đổi có/không chỉ định mới tính lại lượt. */
export function updateTicket(ctx: AppContext, actor: Actor, id: string, i: z.infer<typeof TicketEditInput>): TicketSaveResultDto {
  requirePerm(actor, 'ticket.edit');
  const cur = ctx.db.get<Row>('SELECT * FROM tickets WHERE id = ?', id);
  if (!cur) throw notFound('Phiếu');
  if (cur.status !== 'done') throw conflict('CANCELLED', 'Phiếu đã hủy, không sửa được');
  assertOpen(ctx, cur.day);
  const before = toDtos(ctx, [cur])[0]!;
  const p = price(ctx, actor, i, true);
  const rotationChanged = cur.main_staff_id !== i.mainStaffId || !!cur.designated !== i.designated;
  const shouldCount = !i.designated || getPolicy(ctx).designatedCounts;
  let refunded: boolean | null = null;
  let counted = !!cur.counted_turn;
  ctx.db.tx(() => {
    if (rotationChanged) {
      if (cur.counted_turn) refunded = undoTurn(ctx, actor, id, cur.main_staff_id);
      if (shouldCount) countTurn(ctx, actor, i.mainStaffId, id);
      counted = shouldCount;
    }
    ctx.db.run(
      'UPDATE tickets SET main_staff_id=?, designated=?, counted_turn=?, subtotal=?, discount=?, total=?, tip_total=?, customer_id=?, note=?, updated_by=?, updated_at=? WHERE id=?',
      i.mainStaffId,
      i.designated ? 1 : 0,
      counted ? 1 : 0,
      p.subtotal,
      p.discount,
      p.total,
      p.tipTotal,
      i.customerId,
      i.note,
      actor.userId,
      ctx.now(),
      id,
    );
    writeLinesAndPayments(ctx, id, p, i);
    ctx.audit(actor, 'ticket.update', 'ticket', id, { reason: i.reason, before });
  });
  ctx.notify('tickets', 'rotation');
  return {
    ticket: getTicket(ctx, actor, id),
    rotation: {
      moved: rotationChanged && shouldCount,
      refunded,
      note: refunded === false ? 'Thợ cũ đã có lượt sau phiếu này nên không tự hoàn lượt; quản lý chỉnh tay nếu cần' : null,
    },
  };
}

/** PH-08, XT-09: hủy phiếu, hoàn lượt nếu cấu hình cho phép. */
export function cancelTicket(ctx: AppContext, actor: Actor, id: string, i: z.infer<typeof TicketCancelInput>): TicketSaveResultDto {
  requirePerm(actor, 'ticket.edit');
  const cur = ctx.db.get<Row>('SELECT * FROM tickets WHERE id = ?', id);
  if (!cur) throw notFound('Phiếu');
  if (cur.status !== 'done') throw conflict('CANCELLED', 'Phiếu đã hủy');
  assertOpen(ctx, cur.day);
  let refunded: boolean | null = null;
  ctx.db.tx(() => {
    if (cur.counted_turn && getPolicy(ctx).cancelRefund) refunded = undoTurn(ctx, actor, id, cur.main_staff_id);
    ctx.db.run(
      "UPDATE tickets SET status='cancelled', cancelled_by=?, cancelled_at=?, cancel_reason=?, updated_by=?, updated_at=? WHERE id=?",
      actor.userId,
      ctx.now(),
      i.reason,
      actor.userId,
      ctx.now(),
      id,
    );
    ctx.audit(actor, 'ticket.cancel', 'ticket', id, { reason: i.reason, refunded });
  });
  ctx.notify('tickets', 'rotation');
  return {
    ticket: getTicket(ctx, actor, id),
    rotation: {
      moved: false,
      refunded,
      note: refunded === false ? 'Thợ đã có lượt sau phiếu này nên không tự hoàn lượt; quản lý chỉnh tay nếu cần' : null,
    },
  };
}

/** Phiếu theo danh sách id, giữ đúng thứ tự (dùng cho lịch sử khách). */
export function ticketsByIds(ctx: AppContext, ids: string[]): TicketDto[] {
  if (!ids.length) return [];
  const rows = ctx.db.all<Row>(`SELECT * FROM tickets WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids);
  const byId = new Map(toDtos(ctx, rows).map((t) => [t.id, t]));
  return ids.map((i) => byId.get(i)!).filter(Boolean);
}

export function listDay(ctx: AppContext, actor: Actor, day: string): TicketDayDto {
  requirePerm(actor, 'ticket.create');
  const tickets = toDtos(ctx, ctx.db.all<Row>('SELECT * FROM tickets WHERE day = ? ORDER BY created_at DESC', day));
  const done = tickets.filter((t) => t.status === 'done');
  const byMethod = Object.fromEntries(PAY_METHODS.map((m) => [m, 0])) as Record<PayMethod, number>;
  for (const t of done) for (const p of t.payments) byMethod[p.method] += p.amount;
  return { day, tickets, count: done.length, revenue: done.reduce((a, t) => a + t.total, 0), byMethod };
}
