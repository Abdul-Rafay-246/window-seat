import { P, Color, shade, cached } from './pixel';
import { drawText } from './font';

// Pixel-art train: a diesel locomotive in railway green with a yellow band,
// pulling passenger carriages. Faces right (direction of travel).

export interface Livery { body: Color; band: Color; roof: Color; window: Color; trim: Color }
export const LIVERIES: Record<string, Livery> = {
  green: { body: '#2f6b4f', band: '#f2d27a', roof: '#4a5a54', window: '#2a3448', trim: '#e9e2c8' },
  blue: { body: '#2f5a8a', band: '#f2e6c4', roof: '#4a5560', window: '#22303f', trim: '#e9e2c8' },
  maroon: { body: '#7a2f36', band: '#f2d27a', roof: '#4e4448', window: '#2a2a3a', trim: '#efe2c4' },
  heritage: { body: '#e8dcc0', band: '#7a4a2f', roof: '#6a5a4a', window: '#2e3444', trim: '#7a4a2f' },
};

export const LOCO_W = 74;
export const CAR_W = 66;
export const TRAIN_H = 32;

function bogie(p: P, x: number, y: number) {
  p.rect(x - 2, y, 16, 3, '#2b2b30');
  for (const wx of [x + 2, x + 10]) {
    p.circ(wx, y + 4, 3, '#1e1e22');
    p.circ(wx, y + 4, 1, '#7a7a80');
  }
}

function loco(p: P, ox: number, L: Livery, lit: boolean) {
  const y0 = 2;
  // underframe
  p.rect(ox + 2, y0 + 21, 68, 3, '#26262c');
  bogie(p, ox + 6, y0 + 23);
  bogie(p, ox + 50, y0 + 23);
  // long hood
  p.rect(ox + 4, y0 + 7, 50, 15, L.body);
  p.rect(ox + 4, y0 + 7, 50, 1, shade(L.body, 0.2));
  for (let x = ox + 8; x < ox + 50; x += 4) p.vl(x, y0 + 9, y0 + 14, shade(L.body, -0.2));
  // cab
  p.rect(ox + 54, y0 + 2, 16, 20, L.body);
  p.rect(ox + 54, y0 + 1, 16, 2, L.roof);
  p.rect(ox + 57, y0 + 5, 5, 6, L.window);
  p.rect(ox + 64, y0 + 5, 5, 6, L.window);
  p.px(ox + 57, y0 + 5, '#7fa8c8');
  p.px(ox + 64, y0 + 5, '#7fa8c8');
  // nose
  p.rect(ox + 70, y0 + 8, 3, 14, shade(L.body, -0.1));
  p.rect(ox + 70, y0 + 19, 4, 4, '#c0392b');
  // band & number
  p.rect(ox + 4, y0 + 17, 66, 2, L.band);
  p.rect(ox + 4, y0 + 20, 66, 1, shade(L.band, -0.2));
  drawText(p, '8204', ox + 16, y0 + 11, L.trim, { small: true });
  // roof gear
  p.rect(ox + 18, y0 + 4, 5, 3, '#3a3a40'); // exhaust
  p.rect(ox + 36, y0 + 5, 8, 2, '#5a5a60'); // fan
  p.rect(ox + 60, y0 - 1, 4, 2, '#c9c9c9'); // horn
  // headlight
  p.rect(ox + 71, y0 + 9, 2, 2, lit ? '#fff7c8' : '#e9e2c8');
  if (lit) p.glow(ox + 73, y0 + 10, 6, '#fff3c0', 0.35);
}

function carriage(p: P, ox: number, L: Livery, lit: boolean, idx: number) {
  const y0 = 2;
  p.rect(ox + 2, y0 + 22, 60, 2, '#26262c');
  bogie(p, ox + 6, y0 + 23);
  bogie(p, ox + 46, y0 + 23);
  p.rect(ox, y0 + 4, 64, 19, L.body);
  p.rect(ox + 1, y0 + 1, 62, 4, L.roof);
  p.hl(ox + 2, ox + 61, y0 + 1, shade(L.roof, 0.2));
  p.rect(ox, y0 + 8, 64, 8, L.trim);
  for (let x = ox + 8; x < ox + 56; x += 7) {
    p.rect(x, y0 + 9, 5, 6, lit ? '#ffd98a' : L.window);
    p.px(x, y0 + 9, lit ? '#fff2c4' : '#7fa8c8');
  }
  // doors
  for (const dx of [ox + 2, ox + 57]) { p.rect(dx, y0 + 7, 5, 15, shade(L.body, -0.12)); p.rect(dx + 1, y0 + 9, 3, 4, lit ? '#ffd98a' : L.window); }
  p.rect(ox, y0 + 18, 64, 2, L.band);
  drawText(p, String(idx + 1), ox + 30, y0 + 17, L.band === '#f2d27a' ? '#2b2b2b' : L.trim, { small: true });
  // gangway connector
  p.rect(ox - 2, y0 + 8, 2, 12, '#26262c');
}

/** Full train canvas (cars + loco). `lit` → windows glow (night). */
export function trainCanvas(livery: keyof typeof LIVERIES | string, cars: number, lit: boolean): HTMLCanvasElement {
  return cached(`train:${livery}:${cars}:${lit}`, () => {
    const L = LIVERIES[livery] ?? LIVERIES.green;
    const w = cars * (CAR_W + 2) + LOCO_W + 2;
    const p = new P(w, TRAIN_H);
    for (let i = 0; i < cars; i++) carriage(p, i * (CAR_W + 2) + 2, L, lit, i);
    loco(p, cars * (CAR_W + 2), L, lit);
    return p;
  });
}

export function smokePuff(c: Color, r: number): HTMLCanvasElement {
  return cached(`smoke:${c}:${r}`, () => {
    const p = new P(r * 2 + 2, r * 2 + 2);
    p.circ(r + 1, r + 1, r, c);
    p.circ(r, r, Math.max(1, r - 2), shade(c, 0.15));
    return p;
  });
}
