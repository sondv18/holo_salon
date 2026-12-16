// SPDX-License-Identifier: GPL-3.0-or-later
// Nghiệp vụ quán tóc: dịch vụ, thợ, xoay tua, phiếu (docs/02-dac-ta.md). Tiền là số nguyên đồng.
import { z } from 'zod';

const str = (max: number) => z.string().trim().max(max);
const money = z.number().int().min(0).max(1_000_000_000);
const id = z.string().min(1).max(64);

// ---------- dịch vụ
export const COMMISSION_KINDS = ['percent', 'fixed'] as const;
export type CommissionKind = (typeof COMMISSION_KINDS)[number];

export const ServiceInput = z.object({
  name: str(120).min(1, 'Nhập tên dịch vụ'),
  groupName: str(60).default(''),
  price: money,
  /** Hoa hồng cho thợ: phần trăm (0–100) hoặc số tiền cố định mỗi lần làm. */
  commissionKind: z.enum(COMMISSION_KINDS).default('percent'),
  commissionValue: money.default(0),
  sort: z.number().int().min(0).max(100000).default(0),
  active: z.boolean().default(true),
});
export interface ServiceDto extends z.infer<typeof ServiceInput> {
  id: string;
}

// ---------- thợ
export const StaffInput = z.object({
  name: str(80).min(1, 'Nhập tên thợ'),
  phone: str(30).default(''),
  /** Tài khoản đăng nhập của chính thợ (không bắt buộc): để thợ tự vào ca, xem tiền công của mình. */
  userId: z
    .string()
    .max(64)
    .nullish()
    .transform((v) => v || null),
  sort: z.number().int().min(0).max(100000).default(0),
  active: z.boolean().default(true),
  /** Thợ: có trên bảng xoay tua, nhận phiếu. Không phải thợ (quản lý, thu ngân): chỉ để tính tiền công. */
  isBarber: z.boolean().default(true),
});
export interface StaffDto extends z.infer<typeof StaffInput> {
  id: string;
}

// ---------- xoay tua
export type ShiftState = 'off' | 'on' | 'break';
export type RotationLogKind = 'turn' | 'turn_undo' | 'check_in' | 'break' | 'resume' | 'check_out' | 'manual';

export const RotationPolicySchema = z.object({
  /** XT-02: khách chỉ định thợ thì vẫn tính một lượt (mặc định có). */
  designatedCounts: z.boolean().default(true),
  /** XT-09: hủy phiếu thì hoàn lượt cho thợ (mặc định có). */
  cancelRefund: z.boolean().default(true),
  /** XT-14: lần vào ca đầu tiên của ngày mới thì xếp xuống cuối (mặc định không: giữ thứ tự hôm trước). */
  dayReset: z.boolean().default(false),
});
export type RotationPolicy = z.infer<typeof RotationPolicySchema>;

export interface RotationStaffDto {
  staffId: string;
  name: string;
  state: ShiftState;
  seq: number;
  /** Lượt hôm nay: phiếu có tính lượt / phiếu khách chỉ định không tính lượt. */
  turnsToday: number;
  designatedToday: number;
  lastTurnAt: number | null;
  /** Người đang đăng nhập là chính thợ này (được tự vào ca, nghỉ, ra ca). */
  isMe: boolean;
}
export interface RotationDto {
  day: string;
  /** Đang trong ca, theo thứ tự: người đầu tiên là người đến lượt. */
  queue: RotationStaffDto[];
  onBreak: RotationStaffDto[];
  off: RotationStaffDto[];
  policy: RotationPolicy;
  shopName: string;
  serverTime: number;
}

export const ShiftActionInput = z.object({ action: z.enum(['check_in', 'break', 'resume', 'check_out']) });
export const ReorderInput = z.object({
  /** Thứ tự mới của các thợ đang trong ca (đủ và đúng danh sách). */
  order: z.array(id).min(1).max(200),
  reason: str(300).min(1, 'Nhập lý do chỉnh lượt'),
});

export interface RotationLogDto {
  id: string;
  staffId: string;
  staffName: string;
  kind: RotationLogKind;
  seqBefore: number | null;
  seqAfter: number | null;
  ticketId: string | null;
  ticketCode: string | null;
  userName: string | null;
  reason: string | null;
  createdAt: number;
}

// ---------- phiếu
export const PAY_METHODS = ['cash', 'transfer', 'card'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_METHOD_LABELS: Record<PayMethod, string> = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ' };

export const TicketLineInput = z.object({
  serviceId: id,
  qty: z.number().int().min(1).max(99).default(1),
  /** Giá bán; bỏ trống = giá trong bảng giá. Khác bảng giá cần quyền sửa giá. */
  price: money.optional(),
  /** Thợ làm dòng này; bỏ trống = thợ chính (thợ phụ không tính lượt, XT-03). */
  staffId: id.nullish(),
});

export const TicketInput = z.object({
  /** Mã chống lưu trùng khi bấm hai lần (PH-07). */
  clientKey: z.string().min(8).max(64),
  mainStaffId: id,
  designated: z.boolean().default(false),
  lines: z.array(TicketLineInput).min(1, 'Chọn ít nhất một dịch vụ').max(30),
  discount: money.default(0),
  payments: z
    .array(z.object({ method: z.enum(PAY_METHODS), amount: money }))
    .min(1)
    .max(3),
  /** Tip theo thợ (TC-03): khách trả thêm, 100% cho thợ. */
  tips: z
    .array(z.object({ staffId: id, amount: money }))
    .max(10)
    .default([]),
  customerId: z
    .string()
    .max(64)
    .nullish()
    .transform((v) => v || null),
  note: str(500).default(''),
});
export const TicketEditInput = TicketInput.omit({ clientKey: true }).extend({ reason: str(300).min(1, 'Nhập lý do sửa phiếu') });
export const TicketCancelInput = z.object({ reason: str(300).min(1, 'Nhập lý do hủy phiếu') });

export interface TicketLineDto {
  serviceId: string;
  name: string;
  price: number;
  qty: number;
  staffId: string;
  staffName: string;
  amount: number;
  commission: number;
}
export interface TicketDto {
  id: string;
  code: string;
  day: string;
  mainStaffId: string;
  mainStaffName: string;
  designated: boolean;
  countedTurn: boolean;
  subtotal: number;
  discount: number;
  total: number;
  status: 'done' | 'cancelled';
  note: string;
  lines: TicketLineDto[];
  payments: { method: PayMethod; amount: number }[];
  tips: { staffId: string; staffName: string; amount: number }[];
  tipTotal: number;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  createdBy: string | null;
  createdAt: number;
  updatedAt: number;
  cancelReason: string | null;
}
export interface TicketSaveResultDto {
  ticket: TicketDto;
  /** Kết quả xoay tua của lần lưu này, để báo cho người nhập. */
  rotation: { moved: boolean; refunded: boolean | null; note: string | null };
}
export interface TicketDayDto {
  day: string;
  tickets: TicketDto[];
  count: number;
  revenue: number;
  byMethod: Record<PayMethod, number>;
}

/** Ngày yyyy-mm-dd theo múi giờ (không phụ thuộc múi giờ của máy). */
export function dayOf(ms: number, timeZone?: string): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
  const get = (k: string) => p.find((x) => x.type === k)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Hoa hồng một dòng (TC-01): phần trăm trên số tiền sau giảm giá, hoặc cố định theo số lần làm. */
export function lineCommission(kind: CommissionKind, value: number, amountAfterDiscount: number, qty: number): number {
  return kind === 'percent' ? Math.round((amountAfterDiscount * Math.min(value, 100)) / 100) : value * qty;
}

/** Chia giảm giá của phiếu cho các dòng theo tỷ lệ tiền, tổng khớp từng đồng (PH-05). */
export function splitDiscount(amounts: number[], discount: number): number[] {
  const total = amounts.reduce((a, b) => a + b, 0);
  if (!total || !discount) return amounts.map(() => 0);
  const parts = amounts.map((a) => Math.floor((a * discount) / total));
  let rest = discount - parts.reduce((a, b) => a + b, 0);
  // phần lẻ dồn vào các dòng tiền lớn trước
  const order = amounts.map((a, i) => [a, i] as const).sort((x, y) => y[0] - x[0]);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) {
    const i = order[k]![1];
    parts[i] = parts[i]! + 1;
  }
  return parts;
}
