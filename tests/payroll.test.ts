// SPDX-License-Identifier: GPL-3.0-or-later
// Tiền công (TC-..), khách hàng, thu chi, báo cáo.
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client, makeApp, setupOwner, type TestApp } from './helpers.ts';

let t: TestApp;
let owner: Client;
let clock = 0;
const staff: Record<string, string> = {};
const svc: Record<string, string> = {};
const DAY = '2026-12-15';

const ticket = (who: string, body: Record<string, unknown> = {}) =>
  owner.req('POST', '/tickets', {
    clientKey: randomUUID(),
    mainStaffId: staff[who],
    lines: [{ serviceId: svc.cat, qty: 1 }],
    payments: [{ method: 'cash', amount: 100000 }],
    ...body,
  });
const ok = async (p: Promise<{ statusCode: number; body: string; json: () => any }>) => {
  const r = await p;
  if (r.statusCode >= 300) throw new Error(`${r.statusCode} ${r.body}`);
  return r.json();
};
const pay = (who: string, p: any) => p.rows.find((r: { name: string }) => r.name === who);

beforeEach(async () => {
  clock = Date.UTC(2026, 11, 15, 2, 0, 0);
  t = await makeApp();
  (t.ctx.opts as { now?: () => number }).now = () => clock++;
  owner = await setupOwner(t.app);
  await owner.ok('PUT', '/shop', { name: 'Quán Thử', timezone: 'Asia/Ho_Chi_Minh' });
  svc.cat = (await owner.ok('POST', '/services', { name: 'Cắt', price: 100000, commissionKind: 'percent', commissionValue: 40 })).id;
  svc.goi = (await owner.ok('POST', '/services', { name: 'Gội', price: 50000, commissionKind: 'fixed', commissionValue: 15000 })).id;
  for (const n of ['An', 'Bình']) {
    staff[n] = (await owner.ok('POST', '/staff', { name: n })).id;
    await owner.ok('POST', `/rotation/${staff[n]}/shift`, { action: 'check_in' });
  }
});
afterEach(async () => {
  await t.app.close();
});

describe('tiền công', () => {
  it('TC-01 hoa hồng riêng của thợ ghi đè mức chung; TC-02 đổi mức sau đó không đổi phiếu cũ', async () => {
    await owner.ok('PUT', `/staff/${staff.An}/rates`, { rates: [{ serviceId: svc.cat, kind: 'percent', value: 50 }] });
    await ok(ticket('An'));
    await ok(ticket('Bình'));
    await owner.ok('PUT', `/services/${svc.cat}`, { name: 'Cắt', price: 100000, commissionKind: 'percent', commissionValue: 10 });
    await owner.ok('PUT', `/staff/${staff.An}/rates`, { rates: [] });
    const p = await owner.ok('GET', `/payroll?from=${DAY}&to=${DAY}`);
    expect(pay('An', p).commission).toBe(50000);
    expect(pay('Bình', p).commission).toBe(40000);
  });

  it('TC-03 tip 100% cho thợ, không tính doanh thu; khách trả tổng + tip', async () => {
    const bad = await ticket('An', { tips: [{ staffId: staff.An, amount: 20000 }] });
    expect(bad.statusCode).toBe(422);
    const r = await ok(
      ticket('An', {
        lines: [
          { serviceId: svc.cat, qty: 1 },
          { serviceId: svc.goi, qty: 1, staffId: staff.Bình },
        ],
        tips: [
          { staffId: staff.An, amount: 20000 },
          { staffId: staff.Bình, amount: 10000 },
        ],
        payments: [
          { method: 'cash', amount: 100000 },
          { method: 'transfer', amount: 80000 },
        ],
      }),
    );
    expect(r.ticket.total).toBe(150000);
    expect(r.ticket.tipTotal).toBe(30000);
    const p = await owner.ok('GET', `/payroll?from=${DAY}&to=${DAY}`);
    expect([pay('An', p).tips, pay('Bình', p).tips]).toEqual([20000, 10000]);
    expect([pay('An', p).revenue, pay('Bình', p).revenue]).toEqual([100000, 50000]);
    expect([pay('An', p).commission, pay('Bình', p).commission]).toEqual([40000, 15000]);
    const rep = await owner.ok('GET', `/reports?from=${DAY}&to=${DAY}`);
    expect(rep.revenue).toBe(150000);
    expect(rep.tips).toBe(30000);
  });

  it('TC-04, TC-05 thưởng, phạt, tạm ứng, lương cứng; còn nhận khớp từng đồng', async () => {
    await ok(ticket('An', { discount: 1, payments: [{ method: 'cash', amount: 99999 }] }));
    for (const [kind, amount] of [
      ['bonus', 50000],
      ['penalty', 20000],
      ['advance', 100000],
      ['salary', 3000000],
    ] as const)
      await owner.ok('POST', '/payroll/items', { staffId: staff.An, day: DAY, kind, amount, note: 'thử' });
    const p = await owner.ok('GET', `/payroll?from=${DAY}&to=${DAY}`);
    const a = pay('An', p);
    expect(a.turns).toBe(1);
    expect(a.revenue).toBe(99999);
    expect(a.commission).toBe(40000); // 40% của 99.999, làm tròn
    expect(a.net).toBe(40000 + 50000 + 3000000 - 20000 - 100000);
    expect(p.total.net).toBe(a.net + pay('Bình', p).net);
    const x = await owner.req('GET', `/payroll/export?from=${DAY}&to=${DAY}`);
    expect(x.statusCode).toBe(200);
    expect(x.headers['content-type']).toContain('spreadsheetml');
  });

  it('TC-05 thợ chỉ xem được tiền công của mình', async () => {
    const u = await owner.ok('POST', '/users', { username: 'thoan', fullName: 'An', role: 'barber', password: 'matkhau123' });
    await owner.ok('PUT', `/staff/${staff.An}`, { name: 'An', userId: u.id });
    await ok(ticket('Bình'));
    const tho = new Client(t.app);
    await tho.login('thoan', 'matkhau123');
    const p = await tho.ok('GET', `/payroll?from=${DAY}&to=${DAY}`);
    expect(p.rows.map((r: { name: string }) => r.name)).toEqual(['An']);
    expect((await tho.req('POST', '/payroll/items', { staffId: staff.An, day: DAY, kind: 'bonus', amount: 1 })).statusCode).toBe(403);
    expect((await tho.req('GET', `/reports?from=${DAY}&to=${DAY}`)).statusCode).toBe(403);
  });

  it('TC-06 chốt kỳ: không sửa, hủy phiếu, không thêm khoản; chủ quán mở chốt thì sửa lại được', async () => {
    const r = await ok(ticket('An'));
    const per = await owner.ok('POST', '/payroll/periods', { from: '2026-12-01', to: DAY });
    expect((await owner.req('POST', `/tickets/${r.ticket.id}/cancel`, { reason: 'x' })).statusCode).toBe(409);
    expect((await owner.req('POST', '/payroll/items', { staffId: staff.An, day: DAY, kind: 'bonus', amount: 1 })).statusCode).toBe(409);
    expect((await ticket('Bình')).statusCode).toBe(409);
    expect((await owner.req('POST', '/payroll/periods', { from: DAY, to: '2026-12-31' })).statusCode).toBe(409);

    await owner.ok('POST', '/users', { username: 'quanly', fullName: 'Quản lý', role: 'manager', password: 'matkhau123' });
    const ql = new Client(t.app);
    await ql.login('quanly', 'matkhau123');
    expect((await ql.req('POST', `/payroll/periods/${per.id}/reopen`, { reason: 'x' })).statusCode).toBe(403);

    expect((await owner.req('POST', `/payroll/periods/${per.id}/reopen`, { reason: '' })).statusCode).toBe(422);
    await owner.ok('POST', `/payroll/periods/${per.id}/reopen`, { reason: 'Sửa phiếu nhập nhầm' });
    await owner.ok('POST', `/tickets/${r.ticket.id}/cancel`, { reason: 'Nhầm' });
  });
});

describe('khách hàng', () => {
  it('tìm theo số điện thoại, gắn vào phiếu, lịch sử và tổng chi tiêu', async () => {
    const c = await owner.ok('POST', '/customers', { name: 'Anh Tuấn', phone: '0912 345 678', note: 'Thích cắt ngắn' });
    expect(c.phone).toBe('0912345678');
    expect((await owner.req('POST', '/customers', { name: 'Trùng', phone: '0912345678' })).statusCode).toBe(409);
    await ok(ticket('An', { customerId: c.id }));
    await ok(ticket('Bình', { customerId: c.id }));
    const found = await owner.ok('GET', '/customers?q=345678');
    expect(found.map((x: { id: string }) => x.id)).toEqual([c.id]);
    expect(found[0].visits).toBe(2);
    expect(found[0].spent).toBe(200000);
    const d = await owner.ok('GET', `/customers/${c.id}`);
    expect(d.tickets).toHaveLength(2);
    expect(d.tickets[0].customerName).toBe('Anh Tuấn');
  });
});

describe('lương cứng khai ở hồ sơ nhân viên', () => {
  const sal = async (from: string, to: string) => pay('An', await owner.ok('GET', `/payroll?from=${from}&to=${to}`)).salary;
  it('chia theo ngày trong tháng, trọn tháng đúng bằng lương tháng; đổi lương có ngày áp dụng', async () => {
    await owner.ok('PUT', `/staff/${staff.An}/salary`, { amount: 3100000, from: '2026-12-01' });
    expect(await sal('2026-12-01', '2026-12-31')).toBe(3100000);
    expect(await sal(DAY, DAY)).toBe(100000);
    expect(await sal('2026-11-01', '2026-11-30')).toBe(0);
    await owner.ok('PUT', `/staff/${staff.An}/salary`, { amount: 6200000, from: '2026-12-16' });
    expect(await sal('2026-12-01', '2026-12-31')).toBe(15 * 100000 + 16 * 200000);
    const got = await owner.ok('GET', `/staff/${staff.An}/salary`);
    expect(got.amount).toBe(3100000);
    expect(got.history.map((h: { from: string }) => h.from)).toEqual(['2026-12-16', '2026-12-01']);
    const p = await owner.ok('GET', `/payroll?from=2026-12-01&to=2026-12-31`);
    expect(pay('An', p).net).toBe(pay('An', p).salary);
  });

  it('nghỉ việc thì thôi tính từ hôm đó; thợ không xem được lương người khác; kỳ đã chốt không đổi được', async () => {
    await owner.ok('PUT', `/staff/${staff.An}/salary`, { amount: 3100000, from: '2026-12-01' });
    await owner.ok('PUT', `/staff/${staff.An}`, { name: 'An', active: false });
    expect(await sal('2026-12-01', '2026-12-31')).toBe(14 * 100000);
    const u = await owner.ok('POST', '/users', { username: 'thobinh', fullName: 'Bình', role: 'barber', password: 'matkhau123' });
    await owner.ok('PUT', `/staff/${staff.Bình}`, { name: 'Bình', userId: u.id });
    const tho = new Client(t.app);
    await tho.login('thobinh', 'matkhau123');
    expect((await tho.req('GET', `/staff/${staff.An}/salary`)).statusCode).toBe(403);
    expect(JSON.stringify(await tho.ok('GET', '/staff'))).not.toContain('3100000');
    await owner.ok('POST', '/payroll/periods', { from: '2026-12-01', to: '2026-12-10' });
    expect((await owner.req('PUT', `/staff/${staff.Bình}/salary`, { amount: 1, from: '2026-12-05' })).statusCode).toBe(409);
  });
  it('TC-06 đổi lương từ ngày trước kỳ đã chốt cũng bị chặn (mức mới sẽ lan vào kỳ đó)', async () => {
    await owner.ok('POST', '/payroll/periods', { from: '2026-12-01', to: '2026-12-10' });
    const before = await sal('2026-12-01', '2026-12-10');
    const r = await owner.req('PUT', `/staff/${staff.An}/salary`, { amount: 3100000, from: '2026-11-20' });
    expect(r.statusCode).toBe(409);
    expect(await sal('2026-12-01', '2026-12-10')).toBe(before);
    // sau kỳ chốt thì đổi được; mức có sẵn từ 12/12 chặn phía sau nên khai lùi về 11/12 cũng được
    await owner.ok('PUT', `/staff/${staff.An}/salary`, { amount: 3100000, from: '2026-12-12' });
    await owner.ok('PUT', `/staff/${staff.An}/salary`, { amount: 3000000, from: '2026-12-11' });
  });
});

describe('nhân viên không phải thợ (quản lý, thu ngân)', () => {
  const inRotation = async (id: string) => {
    const r = await owner.ok('GET', '/rotation');
    return [...r.queue, ...r.onBreak, ...r.off].some((x: { staffId: string }) => x.staffId === id);
  };
  it('có hồ sơ, SĐT, lương cứng và dòng tiền công, nhưng không lên bảng xoay tua, không nhận phiếu', async () => {
    const tn = (await owner.ok('POST', '/staff', { name: 'Thu ngân Lan', phone: '0900000001', isBarber: false })).id;
    expect(await inRotation(tn)).toBe(false);
    await owner.ok('PUT', `/staff/${tn}/salary`, { amount: 3100000, from: '2026-12-01' });
    expect(await owner.ok('GET', '/staff-salaries')).toEqual({ [tn]: 3100000 });
    const p = await owner.ok('GET', `/payroll?from=2026-12-01&to=2026-12-31`);
    expect(pay('Thu ngân Lan', p).salary).toBe(3100000);
    const r = await owner.req('POST', '/tickets', { clientKey: randomUUID(), mainStaffId: tn, lines: [{ serviceId: svc.cat, qty: 1 }], payments: [{ method: 'cash', amount: 100000 }] });
    expect(r.statusCode).toBe(422);
    // Thợ thôi làm thợ: rời bảng xoay tua; làm thợ lại: vào cuối vòng
    await owner.ok('PUT', `/staff/${staff.An}`, { name: 'An', isBarber: false });
    expect(await inRotation(staff.An)).toBe(false);
    await owner.ok('PUT', `/staff/${staff.An}`, { name: 'An', isBarber: true });
    expect(await inRotation(staff.An)).toBe(true);
  });
});

describe('dịch vụ hay dùng', () => {
  it('xếp theo số lượng bán trong 30 ngày, bỏ phiếu hủy', async () => {
    expect(await owner.ok('GET', '/services/popular')).toEqual([]);
    await ok(ticket('An', { lines: [{ serviceId: svc.goi, qty: 3 }], payments: [{ method: 'cash', amount: 150000 }] }));
    await ok(ticket('Bình'));
    expect(await owner.ok('GET', '/services/popular')).toEqual([svc.goi, svc.cat]);
    const tk = await ok(ticket('An', { lines: [{ serviceId: svc.cat, qty: 5 }], payments: [{ method: 'cash', amount: 500000 }] }));
    expect((await owner.ok('GET', '/services/popular'))[0]).toBe(svc.cat);
    await owner.ok('POST', `/tickets/${tk.ticket?.id ?? tk.id}/cancel`, { reason: 'nhầm' });
    expect(await owner.ok('GET', '/services/popular')).toEqual([svc.goi, svc.cat]);
  });
});

describe('thu chi', () => {
  it('sổ quỹ: tồn đầu từ lần kiểm két trước, thu tiền mặt của phiếu, thu chi khác, chênh lệch kiểm két', async () => {
    await owner.ok('POST', '/cash/count', { day: '2026-12-14', counted: 500000 });
    await ok(ticket('An'));
    await ok(ticket('Bình', { payments: [{ method: 'transfer', amount: 100000 }] }));
    await owner.ok('POST', '/cash/entries', { kind: 'out', category: 'Vật tư', amount: 80000, note: 'Dầu gội' });
    await owner.ok('POST', '/cash/entries', { kind: 'in', category: 'Bán sản phẩm', amount: 30000 });
    const e = await owner.ok('POST', '/cash/entries', { kind: 'out', category: 'Điện nước', amount: 999 });
    await owner.ok('DELETE', `/cash/entries/${e.id}`);
    const b = await owner.ok('GET', `/cash?day=${DAY}`);
    expect(b.opening).toBe(500000);
    expect(b.ticketCash).toBe(100000);
    expect(b.ticketTransfer).toBe(100000);
    expect(b.expected).toBe(500000 + 100000 + 30000 - 80000);
    expect(b.entries).toHaveLength(2);
    const c = await owner.ok('POST', '/cash/count', { day: DAY, counted: 545000, note: 'Thiếu 5 nghìn' });
    expect(c.count.diff).toBe(-5000);
    const next = await owner.ok('GET', '/cash?day=2026-12-16');
    expect(next.opening).toBe(545000);

    const rep = await owner.ok('GET', `/reports?from=${DAY}&to=${DAY}`);
    expect(rep.cashIn).toBe(30000);
    expect(rep.cashOut).toBe(80000);
    expect(rep.profit).toBe(200000 + 30000 - 80000);
    const x = await owner.req('GET', `/reports/export?from=${DAY}&to=${DAY}`);
    expect(x.statusCode).toBe(200);
  });

  it('thu ngân không vào được thu chi', async () => {
    await owner.ok('POST', '/users', { username: 'thungan', fullName: 'Thu ngân', role: 'cashier', password: 'matkhau123' });
    const tn = new Client(t.app);
    await tn.login('thungan', 'matkhau123');
    expect((await tn.req('GET', `/cash?day=${DAY}`)).statusCode).toBe(403);
  });
});
