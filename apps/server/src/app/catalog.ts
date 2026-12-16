// SPDX-License-Identifier: GPL-3.0-or-later
// Bảng giá dịch vụ và danh sách thợ.
import type { z } from 'zod';
import type { ServiceDto, ServiceInput, StaffDto, StaffInput } from '@sl/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { shopDay } from './shop.ts';
import { setSalary } from './payroll.ts';

export function serviceDto(r: Row): ServiceDto {
  return {
    id: r.id,
    name: r.name,
    groupName: r.group_name,
    price: r.price,
    commissionKind: r.commission_kind,
    commissionValue: r.commission_value,
    sort: r.sort,
    active: !!r.active,
  };
}

export function staffDto(r: Row): StaffDto {
  return { id: r.id, name: r.name, phone: r.phone, userId: r.user_id, sort: r.sort, active: !!r.active, isBarber: !!r.is_barber };
}

/** Ai đăng nhập cũng xem được (để nhập phiếu, xem bảng); chỉ người có quyền mới sửa. */
export function listServices(ctx: AppContext): ServiceDto[] {
  return ctx.db.all<Row>('SELECT * FROM services ORDER BY active DESC, sort, name COLLATE NOCASE').map(serviceDto);
}

/** Id các dịch vụ bán nhiều nhất trong 30 ngày (theo số lượng trên phiếu đã lưu), nhiều nhất `limit`. Dùng cho nhóm Hay dùng ở màn nhập phiếu. */
export function popularServiceIds(ctx: AppContext, limit = 8): string[] {
  const from = shopDay(ctx, ctx.now() - 30 * 86_400_000);
  return ctx.db
    .all<Row>(
      `SELECT l.service_id AS id FROM ticket_lines l JOIN tickets t ON t.id = l.ticket_id JOIN services s ON s.id = l.service_id
       WHERE t.status = 'done' AND t.day >= ? AND s.active = 1 GROUP BY l.service_id ORDER BY SUM(l.qty) DESC, MAX(t.created_at) DESC LIMIT ?`,
      from,
      limit,
    )
    .map((r) => r.id as string);
}

export function saveService(ctx: AppContext, actor: Actor, id: string | null, i: z.infer<typeof ServiceInput>): ServiceDto {
  requirePerm(actor, 'catalog.manage');
  if (i.commissionKind === 'percent' && i.commissionValue > 100) throw badRequest('Hoa hồng phần trăm tối đa 100');
  const now = ctx.now();
  const sid = id ?? uuidv7();
  ctx.db.tx(() => {
    if (id) {
      const r = ctx.db.run(
        'UPDATE services SET name=?, group_name=?, price=?, commission_kind=?, commission_value=?, sort=?, active=?, updated_at=? WHERE id=?',
        i.name,
        i.groupName,
        i.price,
        i.commissionKind,
        i.commissionValue,
        i.sort,
        i.active ? 1 : 0,
        now,
        id,
      );
      if (!r.changes) throw notFound('Dịch vụ');
    } else {
      ctx.db.run(
        'INSERT INTO services(id, name, group_name, price, commission_kind, commission_value, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        sid,
        i.name,
        i.groupName,
        i.price,
        i.commissionKind,
        i.commissionValue,
        i.sort,
        i.active ? 1 : 0,
        now,
        now,
      );
    }
    ctx.audit(actor, id ? 'service.update' : 'service.create', 'service', sid, i);
  });
  ctx.notify('catalog');
  return serviceDto(ctx.db.get<Row>('SELECT * FROM services WHERE id = ?', sid)!);
}

export function listStaff(ctx: AppContext): StaffDto[] {
  return ctx.db.all<Row>('SELECT * FROM staff ORDER BY active DESC, sort, name COLLATE NOCASE').map(staffDto);
}

/** Thợ mới: có chỗ trong vòng xoay ở cuối, chưa vào ca (XT-04). */
function addToRotation(ctx: AppContext, staffId: string, now: number): void {
  const max = ctx.db.get<Row>('SELECT COALESCE(MAX(turn_seq), 0) AS m FROM staff_rotation')!.m as number;
  ctx.db.run("INSERT INTO staff_rotation(staff_id, turn_seq, shift_state, changed_at) VALUES (?,?,'off',?)", staffId, max + 1, now);
}

export function saveStaff(ctx: AppContext, actor: Actor, id: string | null, i: z.infer<typeof StaffInput>): StaffDto {
  requirePerm(actor, 'catalog.manage');
  if (i.userId) {
    if (!ctx.db.get('SELECT 1 FROM users WHERE id = ?', i.userId)) throw badRequest('Tài khoản không tồn tại');
    if (ctx.db.get('SELECT 1 FROM staff WHERE user_id = ? AND id <> ?', i.userId, id ?? '')) throw badRequest('Tài khoản này đã gắn với thợ khác');
  }
  const now = ctx.now();
  const sid = id ?? uuidv7();
  ctx.db.tx(() => {
    if (id) {
      const cur = ctx.db.get<Row>('SELECT * FROM staff WHERE id = ?', id);
      if (!cur) throw notFound('Thợ');
      ctx.db.run(
        'UPDATE staff SET name=?, phone=?, user_id=?, sort=?, active=?, is_barber=?, updated_at=? WHERE id=?',
        i.name,
        i.phone,
        i.userId,
        i.sort,
        i.active ? 1 : 0,
        i.isBarber ? 1 : 0,
        now,
        id,
      );
      // Cho nghỉ việc: ra khỏi bảng xoay tua, thôi tính lương cứng từ hôm nay
      if (!i.active && cur.active) setSalary(ctx, actor, id, shopDay(ctx), 0);
      const rot = ctx.db.get<Row>('SELECT * FROM staff_rotation WHERE staff_id = ?', id);
      if ((!i.active || !i.isBarber) && rot && rot.shift_state !== 'off') {
        ctx.db.run("UPDATE staff_rotation SET shift_state='off', changed_at=? WHERE staff_id=?", now, id);
        ctx.db.run('UPDATE shifts SET check_out_at = ? WHERE staff_id = ? AND check_out_at IS NULL', now, id);
      }
      // Thôi làm thợ: rời bảng xoay tua; thành thợ: vào cuối vòng xoay, chưa vào ca
      if (!i.isBarber && rot) ctx.db.run('DELETE FROM staff_rotation WHERE staff_id = ?', id);
      if (i.isBarber && !rot) addToRotation(ctx, id, now);
    } else {
      ctx.db.run(
        'INSERT INTO staff(id, name, phone, user_id, sort, active, is_barber, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)',
        sid,
        i.name,
        i.phone,
        i.userId,
        i.sort,
        i.active ? 1 : 0,
        i.isBarber ? 1 : 0,
        now,
        now,
      );
      if (i.isBarber) addToRotation(ctx, sid, now);
    }
    ctx.audit(actor, id ? 'staff.update' : 'staff.create', 'staff', sid, i);
  });
  ctx.notify('catalog', 'rotation');
  return staffDto(ctx.db.get<Row>('SELECT * FROM staff WHERE id = ?', sid)!);
}
