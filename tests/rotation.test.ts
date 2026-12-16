// SPDX-License-Identifier: GPL-3.0-or-later
// Xoay tua thợ và phiếu dịch vụ: mỗi test đặt tên theo mã quy tắc trong docs/02-dac-ta.md.
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client, makeApp, setupOwner, type TestApp } from './helpers.ts';

let t: TestApp;
let owner: Client;
let clock = Date.UTC(2026, 11, 15, 2, 0, 0); // 09:00 giờ Việt Nam
const staff: Record<string, string> = {};
const svc: Record<string, string> = {};

const names = async () => (await owner.ok('GET', '/rotation')).queue.map((x: { name: string }) => x.name);
const shift = (who: string, action: string, c: Client = owner) => c.ok('POST', `/rotation/${staff[who]}/shift`, { action });
const ticket = (who: string, opts: { designated?: boolean; services?: string[]; discount?: number; c?: Client; key?: string; price?: number } = {}) => {
  const services = opts.services ?? ['cat'];
  const lines = services.map((s) => ({ serviceId: svc[s]!, qty: 1, ...(opts.price !== undefined ? { price: opts.price } : {}) }));
  const total = (opts.price ?? 0) > 0 ? opts.price! * services.length : services.reduce((a, s) => a + (s === 'cat' ? 70000 : s === 'goi' ? 30000 : 90000), 0);
  return (opts.c ?? owner).req('POST', '/tickets', {
    clientKey: opts.key ?? randomUUID(),
    mainStaffId: staff[who],
    designated: !!opts.designated,
    lines,
    discount: opts.discount ?? 0,
    payments: [{ method: 'cash', amount: total - (opts.discount ?? 0) }],
  });
};
const ok = async (p: Promise<{ statusCode: number; body: string; json: () => any }>) => {
  const r = await p;
  if (r.statusCode >= 300) throw new Error(`${r.statusCode} ${r.body}`);
  return r.json();
};

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 15, 2, 0, 0);
  t = await makeApp();
  (t.ctx.opts as { now?: () => number }).now = () => clock++;
  owner = await setupOwner(t.app);
  await owner.ok('PUT', '/shop', { name: 'Quán Thử', timezone: 'Asia/Ho_Chi_Minh' });
  for (const [k, name, price] of [
    ['cat', 'Cắt tóc', 70000],
    ['goi', 'Gội đầu', 30000],
    ['catgoi', 'Cắt + gội', 90000],
  ] as const) {
    svc[k] = (await owner.ok('POST', '/services', { name, price, commissionKind: 'percent', commissionValue: 40 })).id;
  }
  for (const n of ['An', 'Bình', 'Cường', 'Dũng']) {
    staff[n] = (await owner.ok('POST', '/staff', { name: n })).id;
    await shift(n, 'check_in');
  }
});
afterEach(async () => {
  await t.app.close();
});

describe('xoay tua', () => {
  it('XT-04 vào ca theo thứ tự vào; ví dụ mục 2.3 (XT-01, XT-02, XT-05, XT-06, XT-09)', async () => {
    expect(await names()).toEqual(['An', 'Bình', 'Cường', 'Dũng']);
    await ok(ticket('An'));
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
    const d = await ok(ticket('Dũng', { designated: true }));
    expect(await names()).toEqual(['Bình', 'Cường', 'An', 'Dũng']);
    await shift('Bình', 'break');
    expect(await names()).toEqual(['Cường', 'An', 'Dũng']);
    expect((await owner.ok('GET', '/rotation')).onBreak.map((x: { name: string }) => x.name)).toEqual(['Bình']);
    await shift('Bình', 'resume');
    expect(await names()).toEqual(['Bình', 'Cường', 'An', 'Dũng']);
    const c = await owner.ok('POST', `/tickets/${d.ticket.id}/cancel`, { reason: 'Nhập nhầm' });
    expect(c.rotation.refunded).toBe(true);
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
  });

  it('XT-02 khách chỉ định không tính lượt khi tắt cài đặt', async () => {
    await owner.ok('PUT', '/rotation/policy', { designatedCounts: false, cancelRefund: true, dayReset: false });
    const r = await ok(ticket('Cường', { designated: true }));
    expect(r.rotation.moved).toBe(false);
    expect(r.ticket.countedTurn).toBe(false);
    expect(await names()).toEqual(['An', 'Bình', 'Cường', 'Dũng']);
    const rot = await owner.ok('GET', '/rotation');
    expect(rot.queue.find((x: { name: string }) => x.name === 'Cường').designatedToday).toBe(1);
  });

  it('XT-03 nhiều dịch vụ, thợ phụ: chỉ thợ chính xuống cuối, một lần', async () => {
    const r = await owner.req('POST', '/tickets', {
      clientKey: randomUUID(),
      mainStaffId: staff.An,
      lines: [
        { serviceId: svc.cat, qty: 1 },
        { serviceId: svc.goi, qty: 1, staffId: staff.Bình },
      ],
      payments: [{ method: 'cash', amount: 100000 }],
    });
    expect(r.statusCode).toBe(200);
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
    const logs = await owner.ok('GET', '/rotation/logs');
    expect(logs.filter((l: { kind: string }) => l.kind === 'turn')).toHaveLength(1);
    // Hoa hồng 40% chia đúng thợ từng dòng
    const lines = r.json().ticket.lines;
    expect(lines.map((l: { staffName: string; commission: number }) => [l.staffName, l.commission])).toEqual([
      ['An', 28000],
      ['Bình', 12000],
    ]);
  });

  it('XT-07 ra ca rồi vào lại trong ngày thì xuống cuối', async () => {
    await shift('An', 'check_out');
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng']);
    await shift('An', 'check_in');
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
  });

  it('XT-08 chỉnh tay bắt buộc lý do, chặn danh sách cũ, ghi lịch sử', async () => {
    const order = [staff.Dũng, staff.An, staff.Bình, staff.Cường];
    expect((await owner.req('POST', '/rotation/reorder', { order, reason: '' })).statusCode).toBe(422);
    expect((await owner.req('POST', '/rotation/reorder', { order: order.slice(0, 3), reason: 'x' })).statusCode).toBe(409);
    await owner.ok('POST', '/rotation/reorder', { order, reason: 'Dũng đến sớm nhưng quên vào ca' });
    expect(await names()).toEqual(['Dũng', 'An', 'Bình', 'Cường']);
    const logs = await owner.ok('GET', '/rotation/logs');
    expect(logs.filter((l: { kind: string; reason: string }) => l.kind === 'manual' && l.reason === 'Dũng đến sớm nhưng quên vào ca')).toHaveLength(4);
  });

  it('XT-09 không hoàn lượt khi thợ đã có lượt sau đó; tắt hoàn lượt thì giữ nguyên', async () => {
    const a1 = await ok(ticket('An'));
    await ok(ticket('An'));
    const c = await owner.ok('POST', `/tickets/${a1.ticket.id}/cancel`, { reason: 'Nhầm' });
    expect(c.rotation.refunded).toBe(false);
    expect(c.rotation.note).toBeTruthy();
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);

    await owner.ok('PUT', '/rotation/policy', { designatedCounts: true, cancelRefund: false, dayReset: false });
    const b = await ok(ticket('Bình'));
    const c2 = await owner.ok('POST', `/tickets/${b.ticket.id}/cancel`, { reason: 'Nhầm' });
    expect(c2.rotation.refunded).toBe(null);
    expect(await names()).toEqual(['Cường', 'Dũng', 'An', 'Bình']);
  });

  it('XT-10 sửa phiếu đổi thợ: hoàn lượt thợ cũ, tính lượt thợ mới; XT-11 chỉ đổi tiền thì không đổi lượt', async () => {
    const r = await ok(ticket('An'));
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
    const body = { mainStaffId: staff.Cường, designated: false, lines: [{ serviceId: svc.cat, qty: 1 }], discount: 0, payments: [{ method: 'cash', amount: 70000 }], note: '', reason: 'Ghi nhầm thợ' };
    const e = await owner.ok('PUT', `/tickets/${r.ticket.id}`, body);
    expect(e.rotation.refunded).toBe(true);
    expect(await names()).toEqual(['An', 'Bình', 'Dũng', 'Cường']);
    await owner.ok('PUT', `/tickets/${r.ticket.id}`, { ...body, lines: [{ serviceId: svc.catgoi, qty: 1 }], payments: [{ method: 'transfer', amount: 90000 }], reason: 'Khách làm thêm gội' });
    expect(await names()).toEqual(['An', 'Bình', 'Dũng', 'Cường']);
    expect((await owner.ok('GET', `/tickets/${r.ticket.id}`)).total).toBe(90000);
  });

  it('XT-13 lưu 50 phiếu song song: không trùng số lượt, lịch sử khớp', async () => {
    const who = ['An', 'Bình', 'Cường', 'Dũng'];
    const rs = await Promise.all(Array.from({ length: 50 }, (_, i) => ticket(who[i % 4]!)));
    expect(rs.every((r) => r.statusCode === 200)).toBe(true);
    const rows = t.ctx.db.all<{ turn_seq: number }>('SELECT turn_seq FROM staff_rotation');
    expect(new Set(rows.map((r) => r.turn_seq)).size).toBe(rows.length);
    const turns = t.ctx.db.get<{ n: number }>("SELECT COUNT(*) AS n FROM rotation_logs WHERE kind = 'turn'")!.n;
    expect(turns).toBe(50);
    const codes = new Set(rs.map((r) => r.json().ticket.code));
    expect(codes.size).toBe(50);
  });

  it('XT-14 sang ngày mới giữ thứ tự; bật xếp lại thì theo thứ tự vào ca', async () => {
    await ok(ticket('An'));
    for (const n of ['An', 'Bình', 'Cường', 'Dũng']) await shift(n, 'check_out');
    clock += 24 * 3600_000;
    for (const n of ['Dũng', 'An', 'Bình', 'Cường']) await shift(n, 'check_in');
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);

    await owner.ok('PUT', '/rotation/policy', { designatedCounts: true, cancelRefund: true, dayReset: true });
    for (const n of ['An', 'Bình', 'Cường', 'Dũng']) await shift(n, 'check_out');
    clock += 24 * 3600_000;
    for (const n of ['Dũng', 'An', 'Bình', 'Cường']) await shift(n, 'check_in');
    expect(await names()).toEqual(['Dũng', 'An', 'Bình', 'Cường']);
  });

  it('quyền: thợ tự vào ca cho mình, không cho người khác; thu ngân nhập phiếu nhưng không sửa, không chỉnh lượt', async () => {
    const u = await owner.ok('POST', '/users', { username: 'thoan', fullName: 'An', role: 'barber', password: 'matkhau123' });
    await owner.ok('PUT', `/staff/${staff.An}`, { name: 'An', userId: u.id });
    const tho = new Client(t.app);
    await tho.login('thoan', 'matkhau123');
    expect((await tho.req('POST', `/rotation/${staff.An}/shift`, { action: 'break' })).statusCode).toBe(200);
    expect((await tho.req('POST', `/rotation/${staff.Bình}/shift`, { action: 'break' })).statusCode).toBe(403);
    expect((await tho.req('POST', '/tickets', {})).statusCode).toBe(422);
    expect((await ticket('Bình', { c: tho })).statusCode).toBe(403);
    expect((await tho.ok('GET', '/rotation')).onBreak[0].isMe).toBe(true);

    await owner.ok('POST', '/users', { username: 'thungan', fullName: 'Thu ngân', role: 'cashier', password: 'matkhau123' });
    const tn = new Client(t.app);
    await tn.login('thungan', 'matkhau123');
    const r = await ok(ticket('Bình', { c: tn }));
    expect((await tn.req('POST', `/tickets/${r.ticket.id}/cancel`, { reason: 'x' })).statusCode).toBe(403);
    expect((await tn.req('POST', '/rotation/reorder', { order: [staff.Cường], reason: 'x' })).statusCode).toBe(403);
    // PH-03, PH-05: thu ngân không sửa giá, không giảm giá
    expect((await ticket('Cường', { c: tn, price: 50000 })).statusCode).toBe(403);
    expect((await ticket('Cường', { c: tn, discount: 10000 })).statusCode).toBe(403);
  });
});

describe('phiếu', () => {
  it('PH-04 tiền trả phải bằng tổng; PH-05 giảm giá chia theo dòng khớp từng đồng; PH-06 mã theo ngày', async () => {
    const bad = await owner.req('POST', '/tickets', {
      clientKey: randomUUID(),
      mainStaffId: staff.An,
      lines: [{ serviceId: svc.cat, qty: 1 }],
      payments: [{ method: 'cash', amount: 1 }],
    });
    expect(bad.statusCode).toBe(422);
    const r = await owner.ok('POST', '/tickets', {
      clientKey: randomUUID(),
      mainStaffId: staff.An,
      lines: [
        { serviceId: svc.cat, qty: 1 },
        { serviceId: svc.goi, qty: 1 },
      ],
      discount: 10001,
      payments: [
        { method: 'cash', amount: 50000 },
        { method: 'transfer', amount: 39999 },
      ],
    });
    expect(r.ticket.total).toBe(89999);
    expect(r.ticket.code).toBe('HD-261215-001');
    const shares = t.ctx.db.all<{ discount_share: number }>('SELECT discount_share FROM ticket_lines WHERE ticket_id = ?', r.ticket.id);
    expect(shares.reduce((a, x) => a + x.discount_share, 0)).toBe(10001);
    const day = await owner.ok('GET', '/tickets?day=2026-12-15');
    expect(day.revenue).toBe(89999);
    expect(day.byMethod).toEqual({ cash: 50000, transfer: 39999, card: 0 });
    expect((await ok(ticket('Bình'))).ticket.code).toBe('HD-261215-002');
  });

  it('PH-07 bấm lưu hai lần không tạo hai phiếu, không xoay tua hai lần', async () => {
    const key = randomUUID();
    const a = await ok(ticket('An', { key }));
    const b = await ok(ticket('An', { key }));
    expect(b.ticket.id).toBe(a.ticket.id);
    expect(b.rotation.moved).toBe(false);
    expect(await names()).toEqual(['Bình', 'Cường', 'Dũng', 'An']);
  });

  it('PH-08 sửa, hủy cần lý do; phiếu hủy không tính doanh thu', async () => {
    const r = await ok(ticket('An'));
    expect((await owner.req('POST', `/tickets/${r.ticket.id}/cancel`, { reason: '' })).statusCode).toBe(422);
    await owner.ok('POST', `/tickets/${r.ticket.id}/cancel`, { reason: 'Khách đổi ý' });
    const day = await owner.ok('GET', '/tickets?day=2026-12-15');
    expect(day.count).toBe(0);
    expect(day.revenue).toBe(0);
    expect(day.tickets[0].status).toBe('cancelled');
    expect((await owner.req('POST', `/tickets/${r.ticket.id}/cancel`, { reason: 'x' })).statusCode).toBe(409);
  });

  it('VietQR theo tài khoản quán', async () => {
    expect((await owner.ok('GET', '/vietqr?amount=70000')).payload).toBe(null);
    await owner.ok('PUT', '/shop', { name: 'Quán Thử', bankBin: '970436', bankAccountNo: '0123456789', bankAccountName: 'NGUYEN VAN A' });
    const q = await owner.ok('GET', '/vietqr?amount=70000');
    expect(q.payload).toContain('0123456789');
    expect(q.payload).toContain('540570000');
  });
});
