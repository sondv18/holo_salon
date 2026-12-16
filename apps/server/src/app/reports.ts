// SPDX-License-Identifier: GPL-3.0-or-later
// Báo cáo theo khoảng ngày (ngày, tuần, tháng) và xuất Excel cho báo cáo, bảng tiền công.
import ExcelJS from 'exceljs';
import { PAY_METHODS, PAY_METHOD_LABELS, translate, type Lang, type PayMethod, type ReportDto } from '@sl/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { requirePerm } from './perm.ts';
import { payroll } from './payroll.ts';
import { getShop } from './shop.ts';

export function report(ctx: AppContext, actor: Actor, from: string, to: string): ReportDto {
  requirePerm(actor, 'report.view');
  const q = <T = Row>(sql: string, ...p: (string | number)[]) => ctx.db.all<T & Row>(sql, ...p);
  const one = (sql: string, ...p: (string | number)[]) => ctx.db.get<Row>(sql, ...p)!;
  const done = "t.status = 'done' AND t.day >= ? AND t.day <= ?";
  const tot = one(
    `SELECT COUNT(*) AS n, COALESCE(SUM(subtotal),0) AS subtotal, COALESCE(SUM(discount),0) AS discount, COALESCE(SUM(total),0) AS revenue, COALESCE(SUM(tip_total),0) AS tips FROM tickets t WHERE ${done}`,
    from,
    to,
  );
  const cancelled = one("SELECT COUNT(*) AS n FROM tickets WHERE status = 'cancelled' AND day >= ? AND day <= ?", from, to).n as number;
  const byMethod = Object.fromEntries(PAY_METHODS.map((m) => [m, 0])) as Record<PayMethod, number>;
  for (const r of q(`SELECT p.method, SUM(p.amount) AS s FROM payments p JOIN tickets t ON t.id = p.ticket_id WHERE ${done} GROUP BY p.method`, from, to)) byMethod[r.method as PayMethod] = r.s;
  const byDay = q(`SELECT t.day, COUNT(*) AS tickets, SUM(t.total) AS revenue FROM tickets t WHERE ${done} GROUP BY t.day ORDER BY t.day`, from, to).map((r) => ({
    day: r.day as string,
    tickets: r.tickets as number,
    revenue: r.revenue as number,
  }));
  const pay = payroll(ctx, actor, from, to);
  const byStaff = pay.rows
    .filter((r) => r.turns || r.designated || r.revenue || r.tips)
    .map((r) => ({ staffId: r.staffId, name: r.name, turns: r.turns, designated: r.designated, revenue: r.revenue, commission: r.commission, tips: r.tips }))
    .sort((a, b) => b.revenue - a.revenue);
  const services = q(
    `SELECT l.name, SUM(l.qty) AS qty, SUM(l.amount - l.discount_share) AS amount FROM ticket_lines l JOIN tickets t ON t.id = l.ticket_id WHERE ${done} GROUP BY l.name ORDER BY amount DESC LIMIT 30`,
    from,
    to,
  ).map((r) => ({ name: r.name as string, qty: r.qty as number, amount: r.amount as number }));
  const cash = q('SELECT kind, category, SUM(amount) AS amount FROM cash_entries WHERE deleted_at IS NULL AND day >= ? AND day <= ? GROUP BY kind, category ORDER BY kind, amount DESC', from, to).map(
    (r) => ({ kind: r.kind as 'in' | 'out', category: r.category as string, amount: r.amount as number }),
  );
  const cashIn = cash.filter((c) => c.kind === 'in').reduce((a, c) => a + c.amount, 0);
  const cashOut = cash.filter((c) => c.kind === 'out').reduce((a, c) => a + c.amount, 0);
  const newCustomers = one(
    `SELECT COUNT(*) AS n FROM customers c WHERE (SELECT MIN(t.day) FROM tickets t WHERE t.customer_id = c.id AND t.status = 'done') BETWEEN ? AND ?`,
    from,
    to,
  ).n as number;
  return {
    from,
    to,
    tickets: tot.n,
    cancelled,
    subtotal: tot.subtotal,
    discount: tot.discount,
    revenue: tot.revenue,
    tips: tot.tips,
    byMethod,
    byDay,
    byStaff,
    services,
    cash,
    cashIn,
    cashOut,
    commission: pay.total.commission,
    profit: tot.revenue + cashIn - cashOut,
    newCustomers,
  };
}

// ---------- Excel
const MONEY = '#,##0';

function sheet(wb: ExcelJS.Workbook, name: string, title: string, head: string[], rows: (string | number)[][], moneyCols: number[]) {
  const ws = wb.addWorksheet(name.slice(0, 31));
  ws.addRow([title]).font = { bold: true, size: 13 };
  ws.addRow([]);
  const h = ws.addRow(head);
  h.font = { bold: true };
  h.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  });
  for (const r of rows) ws.addRow(r);
  ws.columns.forEach((c, i) => {
    c.width = i === 0 ? 24 : 15;
    if (moneyCols.includes(i)) c.numFmt = MONEY;
  });
  return ws;
}

export async function reportXlsx(ctx: AppContext, actor: Actor, from: string, to: string, lang: Lang): Promise<Buffer> {
  const r = report(ctx, actor, from, to);
  const tr = (s: string) => translate(lang, s);
  const shop = getShop(ctx).name;
  const range = `${shop} · ${from} → ${to}`;
  const wb = new ExcelJS.Workbook();
  sheet(
    wb,
    tr('Tổng quan'),
    `${tr('Báo cáo')} ${range}`,
    [tr('Chỉ tiêu'), tr('Giá trị')],
    [
      [tr('Số phiếu'), r.tickets],
      [tr('Phiếu đã hủy'), r.cancelled],
      [tr('Tiền dịch vụ'), r.subtotal],
      [tr('Giảm giá'), r.discount],
      [tr('Doanh thu'), r.revenue],
      [tr('Tip cho thợ'), r.tips],
      ...PAY_METHODS.map((m) => [tr(PAY_METHOD_LABELS[m]), r.byMethod[m]] as [string, number]),
      [tr('Thu khác'), r.cashIn],
      [tr('Chi'), r.cashOut],
      [tr('Lãi lỗ'), r.profit],
      [tr('Hoa hồng thợ'), r.commission],
      [tr('Khách mới'), r.newCustomers],
    ],
    [1],
  );
  sheet(wb, tr('Theo ngày'), range, [tr('Ngày'), tr('Số phiếu'), tr('Doanh thu')], r.byDay.map((d) => [d.day, d.tickets, d.revenue]), [2]);
  sheet(
    wb,
    tr('Theo thợ'),
    range,
    [tr('Thợ'), tr('Lượt xoay tua'), tr('Khách chỉ định'), tr('Doanh thu'), tr('Hoa hồng'), tr('Tip')],
    r.byStaff.map((s) => [s.name, s.turns, s.designated, s.revenue, s.commission, s.tips]),
    [3, 4, 5],
  );
  sheet(wb, tr('Dịch vụ'), range, [tr('Dịch vụ'), tr('Số lượng'), tr('Doanh thu')], r.services.map((s) => [s.name, s.qty, s.amount]), [2]);
  sheet(wb, tr('Thu chi'), range, [tr('Nhóm'), tr('Loại'), tr('Số tiền')], r.cash.map((c) => [c.category, tr(c.kind === 'in' ? 'Thu' : 'Chi'), c.amount]), [2]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function payrollXlsx(ctx: AppContext, actor: Actor, from: string, to: string, lang: Lang): Promise<Buffer> {
  const p = payroll(ctx, actor, from, to);
  const tr = (s: string) => translate(lang, s);
  const wb = new ExcelJS.Workbook();
  const head = [tr('Thợ'), tr('Lượt xoay tua'), tr('Khách chỉ định'), tr('Doanh thu'), tr('Hoa hồng'), tr('Tip'), tr('Thưởng'), tr('Lương cứng'), tr('Phạt'), tr('Tạm ứng'), tr('Còn nhận')];
  const line = (n: string, r: Omit<(typeof p.rows)[number], 'staffId' | 'name'>) => [n, r.turns, r.designated, r.revenue, r.commission, r.tips, r.bonus, r.salary, r.penalty, r.advance, r.net];
  const ws = sheet(wb, tr('Tiền công'), `${tr('Bảng tiền công')} ${getShop(ctx).name} · ${from} → ${to}`, head, [...p.rows.map((r) => line(r.name, r)), line(tr('Tổng'), p.total)], [3, 4, 5, 6, 7, 8, 9, 10]);
  ws.lastRow!.font = { bold: true };
  sheet(
    wb,
    tr('Khoản điều chỉnh'),
    `${from} → ${to}`,
    [tr('Ngày'), tr('Thợ'), tr('Loại'), tr('Số tiền'), tr('Ghi chú')],
    p.items.map((i) => [i.day, i.staffName, tr({ bonus: 'Thưởng', penalty: 'Phạt', advance: 'Tạm ứng', salary: 'Lương cứng' }[i.kind]), i.amount, i.note]),
    [3],
  );
  return Buffer.from(await wb.xlsx.writeBuffer());
}
