// SPDX-License-Identifier: GPL-3.0-or-later
// Vai trò và quyền của quán (docs/02-dac-ta.md mục 6).

export type SystemRole = 'owner' | 'manager' | 'cashier' | 'barber';
export const SYSTEM_ROLES: SystemRole[] = ['owner', 'manager', 'cashier', 'barber'];

export const ROLE_LABELS: Record<SystemRole, string> = {
  owner: 'Chủ quán',
  manager: 'Quản lý',
  cashier: 'Thu ngân',
  barber: 'Thợ',
};

/** Quyền trong quán. Các quyền đánh dấu "tùy cấu hình" ở đặc tả sẽ bật/tắt trong Cài đặt (giai đoạn sau). */
export type Permission =
  | 'rotation.view' // xem bảng xoay tua
  | 'rotation.shift' // vào ca / nghỉ / ra ca cho thợ khác
  | 'rotation.reorder' // chỉnh thứ tự xoay tua
  | 'ticket.create' // nhập phiếu
  | 'ticket.price' // sửa giá, giảm giá trên phiếu
  | 'ticket.edit' // sửa, hủy phiếu
  | 'cash.manage' // thu chi
  | 'payroll.view_all' // xem tiền công mọi thợ
  | 'payroll.manage' // nhập thưởng, phạt, tạm ứng, lương cứng
  | 'payroll.close' // chốt kỳ lương, mở chốt (chủ quán)
  | 'report.view' // báo cáo
  | 'customer.manage' // khách hàng
  | 'catalog.manage' // bảng giá, hoa hồng, thợ
  | 'settings.manage' // cài đặt quán, tài khoản, chốt lương
  | 'users.manage';

const MATRIX: Record<SystemRole, Permission[]> = {
  owner: [
    'rotation.view',
    'rotation.shift',
    'rotation.reorder',
    'ticket.create',
    'ticket.price',
    'ticket.edit',
    'cash.manage',
    'payroll.view_all',
    'payroll.manage',
    'payroll.close',
    'report.view',
    'customer.manage',
    'catalog.manage',
    'settings.manage',
    'users.manage',
  ],
  manager: ['rotation.view', 'rotation.shift', 'rotation.reorder', 'ticket.create', 'ticket.price', 'ticket.edit', 'cash.manage', 'payroll.view_all', 'payroll.manage', 'report.view', 'customer.manage'],
  cashier: ['rotation.view', 'rotation.shift', 'ticket.create', 'customer.manage'],
  barber: ['rotation.view'],
};

export function roleCan(role: SystemRole, p: Permission): boolean {
  return MATRIX[role]?.includes(p) ?? false;
}

export function permissionsOf(role: SystemRole): Permission[] {
  return [...(MATRIX[role] ?? [])];
}

export const isOwner = (r: SystemRole) => r === 'owner';
