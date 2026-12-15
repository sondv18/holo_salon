// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { countWords, normalizeSearch, permissionsOf, roleCan, translate } from './index.ts';

describe('shared', () => {
  it('chuẩn hóa tìm kiếm và đếm chữ tiếng Việt', () => {
    expect(normalizeSearch('  Đường  Phố Hà Nội ')).toBe('duong pho ha noi');
    expect(countWords('Cắt tóc nam, gội đầu')).toBe(5);
  });

  it('quyền theo vai trò (đặc tả mục 6)', () => {
    expect(roleCan('owner', 'settings.manage')).toBe(true);
    expect(roleCan('manager', 'ticket.edit')).toBe(true);
    expect(roleCan('manager', 'settings.manage')).toBe(false);
    expect(roleCan('cashier', 'ticket.create')).toBe(true);
    expect(roleCan('cashier', 'ticket.edit')).toBe(false);
    expect(roleCan('cashier', 'rotation.reorder')).toBe(false);
    expect(permissionsOf('barber')).toEqual(['rotation.view']);
  });

  it('dịch câu có tham số', () => {
    expect(translate('vi', 'Xin chào {name}', { name: 'An' })).toBe('Xin chào An');
  });
});
