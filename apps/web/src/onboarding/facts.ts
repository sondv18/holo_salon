// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ kiện cho checklist người mới, đọc từ API có sẵn của HOLO Salon (chỉ GET, không sửa server).
// Mỗi dữ kiện đọc riêng: lỗi/thiếu quyền => undefined (coi như chưa biết, việc đó chưa đánh dấu).
import { apiGet } from './adapter.ts';
import type { Facts, Viewer } from './types.ts';

async function safe<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

// GET /tickets chỉ trả một ngày => dùng báo cáo khoảng rộng để biết quán đã từng có phiếu chưa (đếm bằng SQL).
const ALL_DAYS = 'from=2000-01-01&to=2999-12-31';

export async function loadFacts(v: Viewer): Promise<Facts> {
  const has = (p: string) => v.permissions.includes(p);
  const [shop, services, staff, customers, report] = await Promise.all([
    safe(() => apiGet<{ phone?: string | null; address?: string | null }>('/shop')),
    safe(() => apiGet<unknown[]>('/services')),
    safe(() => apiGet<{ active?: boolean; isBarber?: boolean }[]>('/staff')),
    has('customer.manage') ? safe(() => apiGet<unknown[]>('/customers')) : undefined,
    has('report.view') ? safe(() => apiGet<{ tickets?: number; cancelled?: number }>(`/reports?${ALL_DAYS}`)) : undefined,
  ]);
  return {
    shopInfo: shop ? !!(shop.phone?.trim() || shop.address?.trim()) : undefined,
    hasService: Array.isArray(services) ? services.length > 0 : undefined,
    hasStaff: Array.isArray(staff) ? staff.some((s) => s.active !== false && s.isBarber !== false) : undefined,
    hasCustomer: Array.isArray(customers) ? customers.length > 0 : undefined,
    hasTicket: report && typeof report.tickets === 'number' ? report.tickets + (report.cancelled ?? 0) > 0 : undefined,
  };
}
