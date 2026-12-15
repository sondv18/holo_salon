// SPDX-License-Identifier: GPL-3.0-or-later
import type { z } from 'zod';
import type { ShopDto, ShopInput } from '@sl/shared';
import type { Actor, AppContext } from '../core/context.ts';
import { requirePerm } from './perm.ts';

const KEY = 'shop';
const DEFAULT: ShopDto = { name: 'HOLO Salon', address: '', phone: '' };

export function getShop(ctx: AppContext): ShopDto {
  return { ...DEFAULT, ...ctx.getSetting<Partial<ShopDto>>(KEY, {}) };
}

export function saveShop(ctx: AppContext, actor: Actor, input: z.infer<typeof ShopInput>): ShopDto {
  requirePerm(actor, 'settings.manage');
  ctx.db.tx(() => {
    ctx.setSetting(KEY, input);
    ctx.audit(actor, 'shop.update', 'settings', KEY, input);
  });
  return getShop(ctx);
}
