// SPDX-License-Identifier: GPL-3.0-or-later
// Tiền / số bằng 0 mang dấu âm không được hiện "-0 ₫" / "-0".
import { describe, expect, it } from 'vitest';
import { fmtNum, fmtVnd } from './format.ts';

describe('định dạng số không ra -0', () => {
  it('fmtVnd(-0) và số âm nhỏ hơn 1 đồng', () => {
    expect(fmtVnd(-0)).not.toContain('-');
    expect(fmtVnd(-0.4)).not.toContain('-');
    expect(fmtVnd(-0.4)).toBe(fmtVnd(0));
  });
  it('fmtNum(-0)', () => {
    expect(fmtNum(-0)).toBe(fmtNum(0));
  });
  it('số âm thật vẫn giữ dấu', () => {
    expect(fmtVnd(-5000)).toMatch(/[-−]/);
  });
});
