import { CITIES, CITY } from '../data/cities';
import { ITEMS, ITEM } from '../data/items';

// ---------------------------------------------------------------------------
// Stable mapping between in-game artifacts and ERC-1155 token ids.
// Must match WindowSeatCollectibles.isValidToken():
//   postcards : 1 .. POSTCARD_COUNT          (order of CITIES)
//   items     : 1001 .. 1000 + ITEM_COUNT    (order of ITEMS)
// Only ever APPEND to CITIES / ITEMS, or existing token ids would shift.
// ---------------------------------------------------------------------------

export const ITEM_OFFSET = 1000;
export const POSTCARD_COUNT = CITIES.length;
export const ITEM_COUNT = ITEMS.length;

export type TokenKind = 'postcard' | 'item';

export function tokenIdFor(kind: TokenKind, ref: string): number | null {
  if (kind === 'postcard') {
    const i = CITIES.findIndex((c) => c.id === ref);
    return i < 0 ? null : i + 1;
  }
  const i = ITEMS.findIndex((it) => it.id === ref);
  return i < 0 ? null : ITEM_OFFSET + i + 1;
}

export interface TokenInfo { id: number; kind: TokenKind; ref: string; name: string; description: string; category: string; city?: string; region?: string; rarity: string }

export function tokenInfo(id: number): TokenInfo | null {
  if (id >= 1 && id <= POSTCARD_COUNT) {
    const c = CITIES[id - 1];
    return { id, kind: 'postcard', ref: c.id, name: `Postcard: ${c.name}`, description: `${c.caption} ${c.description}`, category: 'Postcard', city: c.name, region: c.region, rarity: c.rarity };
  }
  if (id > ITEM_OFFSET && id <= ITEM_OFFSET + ITEM_COUNT) {
    const it = ITEMS[id - ITEM_OFFSET - 1];
    const city = it.unlock.city ? CITY[it.unlock.city] : undefined;
    const rarity = it.unlock.postcards && it.unlock.postcards >= 20 ? 'legendary' : city ? city.rarity === 'legendary' ? 'rare' : 'uncommon' : 'common';
    return { id, kind: 'item', ref: it.id, name: it.name, description: it.desc, category: it.category[0].toUpperCase() + it.category.slice(1), city: city?.name, region: city?.region, rarity };
  }
  return null;
}

export const ALL_TOKEN_IDS: number[] = [
  ...CITIES.map((_, i) => i + 1),
  ...ITEMS.map((_, i) => ITEM_OFFSET + i + 1),
];

export { CITY, ITEM };
