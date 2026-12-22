// SPDX-License-Identifier: GPL-3.0-or-later
// Xuất Excel danh sách đơn hằng ngày, cất cạnh bản sao lưu (tùy chọn trong Cài đặt > Sao lưu, mặc định bật).
// File Excel đọc được bằng Excel/Google Sheets mà không cần phần mềm: phòng khi máy hỏng hoặc cần đối chiếu nhanh.
//
// KHUÔN CHUNG cho các app HOLO: phần riêng của từng ngành chỉ là hàm dailyOrderSheets() bên dưới
// (đơn là gì, cột nào). Phần còn lại (lịch xuất, tên file, giữ 5 bản, tải về) giữ nguyên.
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { dayOf } from '@sl/shared';
import type { Actor, AppContext } from '../core/context.ts';
import { backupOptions } from '../core/backup.ts';
import { badRequest, notFound } from '../core/errors.ts';
import type { Row } from '../db/database.ts';
import { requirePerm } from './perm.ts';
import { getShop } from './shop.ts';

/** Số file Excel giữ lại. */
export const ORDERS_EXCEL_KEEP = 5;
/** Khi máy tắt nhiều ngày, lúc bật lại xuất bù tối đa từng này ngày gần nhất. */
const CATCH_UP_DAYS = ORDERS_EXCEL_KEEP;
const SETTING = 'backupOrdersExcel';
const NAME_RE = /^DonHang_\d{4}-\d{2}-\d{2}\.xlsx$/;

type ColType = 'text' | 'money' | 'int' | 'datetime';
export interface Sheet {
  title: string;
  columns: { key: string; header: string; type?: ColType }[];
  rows: Record<string, unknown>[];
}

export function ordersExcelEnabled(ctx: AppContext): boolean {
  return ctx.getSetting<boolean>(SETTING, true);
}

export function setOrdersExcelEnabled(ctx: AppContext, actor: Actor, enabled: boolean): void {
  requirePerm(actor, 'settings.manage');
  ctx.db.tx(() => {
    ctx.setSetting(SETTING, enabled);
    ctx.audit(actor, 'settings.orders_excel', 'settings', SETTING, { enabled });
  });
}

export function ordersExcelDir(ctx: AppContext): string {
  const d = path.join(backupOptions(ctx.opts.dataDir).dir, 'excel');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

const tzOf = (ctx: AppContext) => getShop(ctx).timezone || undefined;

/** Ngày (yyyy-mm-dd) cách hôm nay `back` ngày; hôm nay theo múi giờ của quán, lùi ngày trên lịch (không lệch giờ mùa hè). */
function dayBefore(ctx: AppContext, back: number): string {
  const [y, m, d] = dayOf(ctx.now(), tzOf(ctx)).split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! - back)).toISOString().slice(0, 10);
}

const METHOD: Record<string, string> = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ' };

/**
 * PHẦN RIÊNG TỪNG APP: các trang tính cho đơn của một ngày (theo cột ngày làm việc `day` của phiếu).
 * HOLO Salon: Phiếu dịch vụ (mỗi phiếu một dòng, cả phiếu đã hủy kèm lý do) + Dịch vụ (mỗi dòng dịch vụ của phiếu).
 */
export function dailyOrderSheets(ctx: AppContext, day: string): Sheet[] {
  const tickets = ctx.db.all<Row>(
    `SELECT t.*, s.name AS staff_name, c.name AS customer_name, c.phone AS customer_phone, u.full_name AS cashier,
            (SELECT GROUP_CONCAT(p.method) FROM payments p WHERE p.ticket_id = t.id) AS methods,
            (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.ticket_id = t.id) AS paid
     FROM tickets t LEFT JOIN staff s ON s.id = t.main_staff_id LEFT JOIN customers c ON c.id = t.customer_id LEFT JOIN users u ON u.id = t.created_by
     WHERE t.day = ? ORDER BY t.created_at`,
    day,
  );
  const lines = ctx.db.all<Row>(
    `SELECT t.code, t.status, l.name, l.qty, l.price, l.amount, l.discount_share, l.commission, s.name AS staff_name
     FROM tickets t JOIN ticket_lines l ON l.ticket_id = t.id LEFT JOIN staff s ON s.id = l.staff_id
     WHERE t.day = ? ORDER BY t.created_at, l.sort`,
    day,
  );
  const status = (s: string) => (s === 'cancelled' ? 'Đã hủy' : 'Hoàn tất');
  const methods = (s: unknown) =>
    [...new Set(String(s ?? '').split(',').filter(Boolean))].map((m) => METHOD[m] ?? m).join(', ');
  return [
    {
      title: 'Phiếu dịch vụ',
      columns: [
        { key: 'code', header: 'Số phiếu' },
        { key: 'at', header: 'Giờ', type: 'datetime' },
        { key: 'status', header: 'Trạng thái' },
        { key: 'customer', header: 'Khách hàng' },
        { key: 'phone', header: 'Điện thoại' },
        { key: 'staff', header: 'Thợ chính' },
        { key: 'designated', header: 'Khách chỉ định' },
        { key: 'subtotal', header: 'Tiền dịch vụ', type: 'money' },
        { key: 'discount', header: 'Giảm giá', type: 'money' },
        { key: 'total', header: 'Tổng tiền', type: 'money' },
        { key: 'tip', header: 'Tip', type: 'money' },
        { key: 'paid', header: 'Khách trả', type: 'money' },
        { key: 'methods', header: 'Hình thức' },
        { key: 'cashier', header: 'Người lập phiếu' },
        { key: 'note', header: 'Ghi chú' },
      ],
      rows: tickets.map((r) => ({
        code: r.code,
        at: r.created_at,
        status: status(r.status),
        customer: r.customer_name ?? '',
        phone: r.customer_phone ?? '',
        staff: r.staff_name ?? '',
        designated: r.designated ? 'Có' : '',
        subtotal: r.subtotal,
        discount: r.discount,
        total: r.total,
        tip: r.tip_total,
        paid: r.paid,
        methods: methods(r.methods),
        cashier: r.cashier ?? '',
        note: [r.status === 'cancelled' && r.cancel_reason ? `Lý do hủy: ${r.cancel_reason}` : '', r.note].filter(Boolean).join(' · '),
      })),
    },
    {
      title: 'Dịch vụ',
      columns: [
        { key: 'code', header: 'Số phiếu' },
        { key: 'name', header: 'Dịch vụ' },
        { key: 'staff', header: 'Thợ làm' },
        { key: 'qty', header: 'Số lượng', type: 'int' },
        { key: 'price', header: 'Đơn giá', type: 'money' },
        { key: 'amount', header: 'Thành tiền', type: 'money' },
        { key: 'discount', header: 'Giảm giá', type: 'money' },
        { key: 'commission', header: 'Hoa hồng thợ', type: 'money' },
        { key: 'status', header: 'Trạng thái' },
      ],
      rows: lines.map((r) => ({
        code: r.code,
        name: r.name,
        staff: r.staff_name ?? '',
        qty: r.qty,
        price: r.price,
        amount: r.amount,
        discount: r.discount_share,
        commission: r.commission,
        status: status(r.status),
      })),
    },
  ];
}

/** Ngày giờ theo múi giờ quán, dạng Date có các thành phần UTC = giờ đồng hồ của quán (Excel không có múi giờ). */
function wallDate(ms: number, tz?: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ms));
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return new Date(Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')));
}

async function sheetsToXlsx(sheets: Sheet[], tz?: string): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'HOLO Salon';
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.title.slice(0, 31));
    ws.addRow(s.columns.map((c) => c.header));
    ws.getRow(1).font = { bold: true };
    for (const r of s.rows)
      ws.addRow(
        s.columns.map((c) => {
          const v = r[c.key];
          if (v === null || v === undefined) return '';
          if (c.type === 'datetime') return typeof v === 'number' ? wallDate(v, tz) : '';
          return v;
        }),
      );
    s.columns.forEach((c, i) => {
      const col = ws.getColumn(i + 1);
      col.width = c.type === 'money' ? 14 : c.type === 'datetime' ? 18 : Math.max(10, c.header.length + 2);
      if (c.type === 'money' || c.type === 'int') col.numFmt = '#,##0';
      if (c.type === 'datetime') col.numFmt = 'hh:mm dd/mm/yyyy';
    });
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function prune(dir: string): void {
  const files = fs
    .readdirSync(dir)
    .filter((f) => NAME_RE.test(f))
    .sort()
    .reverse();
  for (const f of files.slice(ORDERS_EXCEL_KEEP)) fs.rmSync(path.join(dir, f), { force: true });
}

/** Ghi file Excel của một ngày yyyy-mm-dd (ghi đè nếu đã có). Ngày không có đơn thì không tạo file. Trả tên file hoặc null. */
export async function exportOrdersExcel(ctx: AppContext, day: string): Promise<string | null> {
  const sheets = dailyOrderSheets(ctx, day);
  if (sheets.every((s) => s.rows.length === 0)) return null;
  const name = `DonHang_${day}.xlsx`;
  const buf = await sheetsToXlsx(sheets, tzOf(ctx));
  const dir = ordersExcelDir(ctx);
  const tmp = path.join(dir, `${name}.tmp`);
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, path.join(dir, name));
  prune(dir);
  return name;
}

/**
 * Gọi định kỳ (cùng nhịp sao lưu hằng ngày). Xuất các ngày đã kết thúc chưa xuất, tối đa CATCH_UP_DAYS ngày gần nhất.
 * Ngày hôm nay chưa xuất vì còn đang làm việc.
 */
export async function runDailyOrdersExcel(ctx: AppContext): Promise<string[]> {
  if (!ordersExcelEnabled(ctx)) return [];
  const yesterday = dayBefore(ctx, 1);
  const last = ctx.getMeta('orders_excel_last_day') ?? '';
  if (last >= yesterday) return [];
  const done: string[] = [];
  for (let back = CATCH_UP_DAYS; back >= 1; back--) {
    const day = dayBefore(ctx, back);
    if (day <= last) continue;
    const name = await exportOrdersExcel(ctx, day);
    if (name) done.push(name);
  }
  ctx.setMeta('orders_excel_last_day', yesterday);
  return done;
}

/** Kiểm tra mỗi giờ (lần đầu sau 1 phút). */
export function scheduleDailyOrdersExcel(ctx: AppContext, log: (msg: string, err?: unknown) => void): NodeJS.Timeout {
  const tick = () => {
    runDailyOrdersExcel(ctx).then(
      (files) => files.length && log(`orders excel ok: ${files.join(', ')}`),
      (e) => log('daily orders excel failed', e),
    );
  };
  setTimeout(tick, 60_000).unref();
  const t = setInterval(tick, 3600_000);
  t.unref();
  return t;
}

export function listOrdersExcel(ctx: AppContext, actor: Actor) {
  requirePerm(actor, 'settings.manage');
  const dir = ordersExcelDir(ctx);
  const items = fs
    .readdirSync(dir)
    .filter((f) => NAME_RE.test(f))
    .sort()
    .reverse()
    .map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, size: st.size, createdAt: st.mtimeMs };
    });
  return { enabled: ordersExcelEnabled(ctx), keep: ORDERS_EXCEL_KEEP, items };
}

export function readOrdersExcel(ctx: AppContext, actor: Actor, name: string): Buffer {
  requirePerm(actor, 'settings.manage');
  if (!NAME_RE.test(name)) throw badRequest('Tên file không hợp lệ');
  const f = path.join(ordersExcelDir(ctx), name);
  if (!fs.existsSync(f)) throw notFound('File');
  return fs.readFileSync(f);
}
