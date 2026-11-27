import { P, shade, cached, mix } from './pixel';
import { landmarkCanvas, LANDMARKS } from './landmarks';
import { drawText, textWidth } from './font';
import { ITEM, ItemDef, ItemKind } from '../data/items';
import { outline } from './characters';

// ---------------------------------------------------------------------------
// Pixel painters for every cabin item kind, plus wallpaper/floor/curtain
// patterns. Items are small (8-48px) and outlined so they read on any wall.
// ---------------------------------------------------------------------------

const SIZE: Record<ItemKind, [number, number]> = {
  shell: [12, 9], 'truck-panel': [34, 26], kite: [16, 22], frame: [30, 22], cloth: [24, 30], rug: [56, 10], lantern: [10, 16],
  sign: [40, 12], kettle: [16, 13], poster: [20, 28], vase: [11, 16], 'lamp-camel': [16, 26], bangles: [14, 8], chappal: [16, 6],
  basket: [16, 11], pinecone: [8, 10], mini: [30, 24], ball: [10, 10], scroll: [14, 30], books: [14, 9], figurine: [10, 14],
  jar: [14, 16], fan: [18, 34], cart: [20, 12], charpai: [52, 16], magnet: [12, 12], bell: [10, 12], flowers: [10, 16],
  plant: [16, 22], box: [14, 8], chair: [18, 28], 'salt-lamp': [10, 13], ticket: [26, 12], topi: [12, 7], drum: [18, 14],
  pakhi: [14, 18], boat: [24, 10], instrument: [28, 18], hat: [20, 9], fossil: [12, 8], hockey: [8, 30], bat: [8, 30],
  sack: [16, 18], cushion: [22, 10], table: [40, 18], bookshelf: [30, 44], berth: [60, 26], 'lamp-floor': [14, 46], radio: [18, 13],
  map: [32, 24], 'train-model': [30, 10], clock: [16, 16], plaque: [26, 16], thermos: [7, 14],
};

export function itemSize(kind: ItemKind): [number, number] {
  return SIZE[kind];
}

function paint(def: ItemDef): P {
  const [w, h] = SIZE[def.kind];
  const p = new P(w, h);
  const [a, b, c] = def.c;
  switch (def.kind) {
    case 'shell':
      for (let i = 0; i < 5; i++) p.line(6, 8, 1 + i * 2.5, 1 + Math.abs(2 - i), i % 2 ? a : b);
      p.ellipse(6, 5, 5, 3, a); for (let i = 0; i < 5; i++) p.line(6, 8, 2 + i * 2, 2, b); p.rect(4, 7, 5, 2, b); break;
    case 'truck-panel': {
      p.rect(0, 0, w, h, a); p.box(0, 0, w, h, b); p.box(2, 2, w - 4, h - 4, c);
      for (let x = 3; x < w - 3; x += 4) { p.px(x, 3, b); p.px(x + 2, h - 4, b); }
      p.circ(17, 13, 6, '#2f8a5a'); p.circ(17, 12, 3, '#3f7fc2'); p.px(17, 11, b);
      for (let i = 0; i < 5; i++) p.line(17, 13, 11 + i * 3, 5, i % 2 ? b : '#e86aa0');
      p.rect(5, 18, 8, 3, c); p.rect(21, 18, 8, 3, c); break;
    }
    case 'kite':
      p.poly([[8, 0], [15, 8], [8, 17], [1, 8]], a); p.vl(8, 0, 17, b); p.hl(2, 14, 8, b); p.poly([[8, 0], [15, 8], [8, 8]], shade(a, 0.15));
      p.line(8, 17, 6, 21, b); p.line(6, 21, 9, 21, b); break;
    case 'frame': {
      p.rect(0, 0, w, h, a); p.rect(1, 1, w - 2, h - 2, shade(a, 0.2));
      const inner = new P(w - 6, h - 6);
      inner.vgrad(0, 0, inner.w, inner.h, ['#e3a7a0', '#f6d0a8', '#fbe8c4']);
      if (b && LANDMARKS[b]) { const lm = landmarkCanvas(b); const s = Math.min((inner.w - 2) / lm.width, (inner.h - 2) / lm.height); inner.blitScaled(lm, (inner.w - lm.width * s) / 2, inner.h - lm.height * s, lm.width * s, lm.height * s); }
      p.blit(inner, 3, 3); break;
    }
    case 'cloth':
      p.rect(1, 0, w - 2, 2, '#6b4a2f');
      p.rect(2, 2, w - 4, h - 3, a);
      for (let y = 4; y < h - 2; y += 4) for (let x = 3 + (y % 8 ? 2 : 0); x < w - 3; x += 4) { p.px(x, y, b); p.px(x + 1, y + 1, b); }
      p.hl(2, w - 3, h - 2, shade(a, -0.25)); for (let x = 2; x < w - 2; x += 2) p.px(x, h - 1, b); break;
    case 'rug':
      p.rect(2, 0, w - 4, h, a); p.box(3, 1, w - 6, h - 2, b);
      for (let x = 8; x < w - 8; x += 8) { p.px(x, 4, c ?? b); p.px(x + 1, 5, c ?? b); p.px(x - 1, 5, c ?? b); p.px(x, 6, c ?? b); }
      for (let y = 1; y < h; y += 2) { p.px(0, y, b); p.px(w - 1, y, b); } break;
    case 'lantern':
      p.rect(4, 0, 2, 2, '#3a3a3a'); p.rect(2, 2, 6, 2, '#3a3a3a'); p.rect(1, 4, 8, 9, a); p.rect(3, 6, 4, 5, b); p.rect(2, 13, 6, 2, '#3a3a3a'); break;
    case 'sign':
      p.rect(0, 0, w, h, a); p.box(0, 0, w, h, '#efe9dc'); { const t = (b ?? '').slice(0, 6); drawText(p, t, Math.round((w - textWidth(t)) / 2), 3, '#efe9dc'); } break;
    case 'kettle':
      p.ellipse(8, 8, 6, 4, a); p.rect(5, 3, 6, 2, shade(a, 0.1)); p.rect(7, 1, 2, 2, b); p.line(13, 7, 15, 4, a); p.line(2, 6, 1, 9, b); p.hl(3, 12, 11, shade(a, -0.25)); p.px(5, 7, shade(a, 0.35)); break;
    case 'poster':
      p.rect(0, 0, w, h, '#efe2c4'); p.rect(2, 2, w - 4, 14, a); p.circ(10, 9, 4, b); p.rect(3, 19, 14, 2, a); p.rect(3, 23, 10, 1, '#6b5a4a'); p.rect(3, 25, 12, 1, '#6b5a4a'); break;
    case 'vase':
      p.ellipse(5, 10, 5, 5, a); p.rect(3, 1, 5, 5, a); p.rect(2, 0, 7, 2, b); p.hl(1, 9, 9, b); p.px(3, 8, b); p.px(7, 11, b); p.px(5, 12, b); p.px(2, 10, shade(a, 0.3)); break;
    case 'lamp-camel':
      p.vl(8, 18, 24, '#6b4a2f'); p.rect(4, 24, 9, 2, '#6b4a2f');
      p.ellipse(8, 10, 7, 9, a); for (let y = 3; y < 18; y += 3) p.hl(2, 14, y, b); p.px(8, 1, '#6b4a2f');
      p.emissive.push((q) => q.glow(8, 10, 9, '#ffd98a', 0.25)); break;
    case 'bangles':
      [a, b, c ?? a].forEach((col, i) => { p.ellipse(3 + i * 4, 4, 3, 3, col); p.ellipse(3 + i * 4, 4, 1, 1, 'rgba(0,0,0,0)'); });
      p.ctx.clearRect(2, 3, 2, 2); p.ctx.clearRect(6, 3, 2, 2); p.ctx.clearRect(10, 3, 2, 2); break;
    case 'chappal':
      p.rect(0, 3, 7, 3, a); p.rect(9, 3, 7, 3, a); p.rect(1, 1, 5, 2, b); p.rect(10, 1, 5, 2, b); p.hl(0, 6, 5, shade(a, -0.3)); p.hl(9, 15, 5, shade(a, -0.3)); break;
    case 'basket':
      p.rect(1, 4, 14, 7, a); for (let x = 2; x < 15; x += 2) p.vl(x, 5, 10, shade(a, -0.2)); p.hl(1, 14, 7, shade(a, -0.2));
      for (let i = 0; i < 6; i++) p.circ(3 + i * 2, 3, 1, b); p.px(8, 1, b); break;
    case 'pinecone':
      for (let y = 0; y < 9; y++) { const hw = Math.round(Math.sin((y / 9) * Math.PI) * 3.5); p.hl(4 - hw, 4 + hw, y + 1, y % 2 ? a : shade(a, -0.25)); } p.px(4, 0, '#4f8a44'); break;
    case 'mini': {
      const id = a; p.rect(0, h - 3, w, 3, '#6b4a2f'); p.hl(0, w, h - 3, '#8a6a4a');
      if (LANDMARKS[id]) { const lm = landmarkCanvas(id); const s = Math.min(w / lm.width, (h - 3) / lm.height); p.blitScaled(lm, (w - lm.width * s) / 2, h - 3 - lm.height * s, lm.width * s, lm.height * s); }
      break;
    }
    case 'ball':
      p.circ(5, 5, 4, a); p.px(5, 5, '#2b2b2b'); p.px(4, 4, '#2b2b2b'); p.px(6, 4, '#2b2b2b'); p.px(2, 6, '#2b2b2b'); p.px(8, 6, '#2b2b2b'); p.px(5, 8, '#2b2b2b'); p.px(3, 3, '#ffffff'); break;
    case 'scroll':
      p.rect(0, 0, w, 3, b); p.rect(1, 3, w - 2, h - 6, a); p.rect(0, h - 3, w, 3, b);
      for (let y = 6; y < h - 5; y += 3) p.squiggle(3, y, w - 6, '#5a3420', y); break;
    case 'books':
      p.rect(0, 5, 14, 4, a); p.rect(1, 2, 12, 3, b); p.rect(2, 0, 10, 2, '#3f6fa8'); p.hl(0, 13, 6, '#efe2c4'); p.hl(1, 12, 3, '#efe2c4'); break;
    case 'figurine':
      p.rect(2, 12, 6, 2, b); p.ellipse(5, 7, 3, 5, a); p.circ(5, 2, 2, a); p.px(4, 2, b); p.px(6, 2, b); break;
    case 'jar':
      p.ellipse(7, 9, 6, 6, a); p.rect(4, 1, 6, 3, a); p.rect(3, 0, 8, 2, b); p.hl(2, 12, 9, b); p.px(4, 6, shade(a, 0.3)); break;
    case 'fan':
      p.rect(7, 18, 3, 14, b); p.rect(3, 32, 11, 2, a);
      p.circ(9, 9, 8, shade(b, 0.1)); p.circ(9, 9, 7, 'rgba(0,0,0,0)');
      for (let i = 0; i < 3; i++) { const ang = i * 2.1; p.line(9, 9, 9 + Math.cos(ang) * 6, 9 + Math.sin(ang) * 6, a); p.line(9, 9, 9 + Math.cos(ang + 0.3) * 6, 9 + Math.sin(ang + 0.3) * 6, a); }
      p.circ(9, 9, 2, a); p.box(1, 1, 17, 17, b); break;
    case 'cart':
      p.rect(2, 2, 16, 5, a); p.circ(5, 9, 2, b); p.circ(15, 9, 2, b); p.line(18, 4, 20, 2, b); p.hl(2, 17, 2, shade(a, 0.2)); break;
    case 'charpai':
      p.rect(0, 2, 4, 14, a); p.rect(48, 2, 4, 14, a); p.rect(0, 2, 52, 3, a);
      for (let x = 4; x < 48; x += 2) for (let y = 5; y < 9; y += 2) p.px(x + (y % 4 ? 1 : 0), y, b);
      p.rect(4, 5, 44, 4, mix(b, a, 0.2)); for (let x = 4; x < 48; x += 3) p.px(x, 6, shade(b, -0.25)); p.hl(0, 51, 9, a); break;
    case 'magnet':
      p.rect(0, 0, w, h, '#efe9dc'); p.box(0, 0, w, h, a);
      if (LANDMARKS[b]) { const lm = landmarkCanvas(b); const s = Math.min((w - 2) / lm.width, (h - 2) / lm.height); p.blitScaled(lm, (w - lm.width * s) / 2, h - 1 - lm.height * s, lm.width * s, lm.height * s); } break;
    case 'bell':
      p.vl(5, 0, 2, '#3a3a3a'); p.dome(5, 9, 4, a); p.rect(1, 9, 9, 2, b); p.px(5, 11, b); p.px(3, 6, shade(a, 0.3)); break;
    case 'flowers':
      p.rect(2, 10, 6, 6, '#8a5a36'); for (const [x, y] of [[3, 3], [6, 2], [5, 6], [2, 7], [7, 6]]) { p.line(5, 10, x, y, b); p.circ(x, y, 1, a); } break;
    case 'plant': {
      p.rect(4, h - 7, 8, 7, b); p.hl(3, 12, h - 7, shade(b, 0.2));
      if (a === '#2f5a3e' || a === '#2f5e48') { for (let i = 0; i < h - 8; i++) { const ww = Math.round(((h - 8 - i) / (h - 8)) * 5); p.hl(8 - ww, 8 + ww, i, i % 3 ? a : shade(a, 0.15)); } }
      else for (let i = 0; i < 7; i++) { const x = 2 + i * 2; p.line(8, h - 7, x, 3 + (i % 3) * 3, a); p.ellipse(x, 3 + (i % 3) * 3, 2, 1, shade(a, i % 2 ? 0.15 : 0)); }
      break;
    }
    case 'box':
      p.rect(0, 2, 14, 6, a); p.rect(0, 0, 14, 3, shade(a, 0.15)); p.box(2, 3, 10, 4, b); p.px(7, 5, b); break;
    case 'chair':
      p.rect(2, 0, 14, 3, a); p.rect(2, 0, 2, 26, a); p.rect(14, 0, 2, 26, a);
      for (let y = 4; y < 14; y += 3) p.hl(4, 13, y, b); p.rect(1, 14, 16, 3, a); p.rect(2, 17, 2, 11, a); p.rect(14, 17, 2, 11, a); p.px(9, 1, b); break;
    case 'salt-lamp':
      p.rect(2, 11, 6, 2, '#6b4a2f'); p.poly([[1, 11], [3, 2], [6, 0], [9, 4], [9, 11]], a); p.px(4, 5, b); p.px(6, 8, b);
      p.emissive.push((q) => q.glow(5, 6, 7, '#ffb0a0', 0.3)); break;
    case 'ticket':
      p.rect(0, 0, w, h, a); p.box(0, 0, w, h, shade(a, -0.3));
      for (let y = 1; y < h; y += 2) p.px(18, y, shade(a, -0.3)); drawText(p, 'WS', 20, 3, '#5a3420', { small: true });
      drawText(p, (b ?? '').slice(0, 4), 2, 3, '#5a3420', { small: true }); break;
    case 'topi':
      p.rect(0, 2, 12, 5, a); p.rect(4, 4, 4, 3, 'rgba(0,0,0,0)'); p.ctx.clearRect(4, 4, 4, 3);
      for (let x = 0; x < 12; x += 2) { p.px(x, 3, b); p.px(x + 1, 5, '#ffffff'); } p.hl(1, 10, 1, shade(a, 0.2)); break;
    case 'drum':
      p.rect(2, 2, 14, 10, a); p.ellipse(2, 7, 2, 5, b); p.ellipse(16, 7, 2, 5, b); for (let x = 3; x < 16; x += 3) p.line(x, 2, x + 2, 11, b); break;
    case 'pakhi':
      p.rect(2, 0, 10, 12, a); for (let y = 1; y < 12; y += 2) p.hl(2, 11, y, b); p.box(2, 0, 10, 12, shade(a, -0.3)); p.rect(6, 12, 2, 6, '#6b4a2f'); break;
    case 'boat':
      p.poly([[0, 4], [24, 4], [20, 9], [4, 9]], a); p.hl(1, 22, 4, shade(a, 0.2)); p.vl(12, 0, 4, '#5a3420'); p.rect(8, 1, 4, 3, b); break;
    case 'instrument':
      p.rect(2, 6, 24, 11, a); p.rect(2, 2, 24, 4, shade(a, 0.1)); for (let x = 4; x < 24; x += 2) p.vl(x, 3, 5, b); for (let x = 6; x < 22; x += 3) p.rect(x, 9, 2, 6, b); break;
    case 'hat':
      p.rect(0, 6, 20, 3, a); p.rect(5, 1, 10, 5, a); p.hl(5, 14, 4, b); p.hl(0, 19, 8, shade(a, -0.2)); break;
    case 'fossil':
      p.ellipse(6, 4, 6, 4, a); for (let r = 1; r < 4; r++) p.circ(6, 4, r, r % 2 ? b : a); p.ellipse(6, 4, 6, 4, 'rgba(0,0,0,0)'); break;
    case 'hockey':
      p.rect(3, 0, 2, 26, a); p.rect(1, 25, 5, 4, a); p.rect(3, 0, 2, 6, b); break;
    case 'bat':
      p.rect(3, 0, 2, 9, b); p.rect(1, 9, 6, 21, a); p.vl(4, 11, 28, shade(a, -0.15)); break;
    case 'sack':
      p.rect(2, 4, 12, 14, a); p.rect(4, 1, 8, 4, a); p.hl(4, 11, 3, shade(a, -0.3)); p.rect(5, 9, 6, 4, b); break;
    case 'cushion':
      p.rect(1, 2, w - 2, h - 3, a); for (let x = 3; x < w - 3; x += 4) { p.rect(x, 4, 2, 2, b); } p.hl(1, w - 2, h - 2, shade(a, -0.25)); break;
    case 'table':
      p.rect(0, 0, 40, 4, a); p.hl(0, 39, 0, shade(a, 0.2)); p.rect(3, 4, 3, 14, b); p.rect(34, 4, 3, 14, b); p.rect(3, 8, 34, 2, b); break;
    case 'bookshelf':
      p.rect(0, 0, 30, 44, a); p.rect(2, 2, 26, 40, b);
      for (let s = 0; s < 4; s++) { p.rect(2, 11 + s * 10, 26, 2, a); for (let i = 0; i < 6; i++) p.rect(3 + i * 4, 3 + s * 10, 3, 8, ['#c0453a', '#3f6fa8', '#e8c25a', '#4f9a5a', '#efe2c4', '#7a2f36'][(i + s) % 6]); } break;
    case 'berth':
      p.rect(0, 10, 60, 10, a); p.rect(0, 8, 60, 3, b); p.rect(2, 4, 14, 6, '#f4f0e6'); p.rect(0, 0, 4, 24, '#6b4329'); p.rect(56, 0, 4, 24, '#6b4329'); p.rect(0, 20, 60, 3, '#6b4329');
      for (let x = 20; x < 56; x += 6) p.px(x, 13, shade(a, 0.2)); break;
    case 'lamp-floor':
      p.rect(4, 44, 6, 2, a); p.vl(7, 12, 44, a); p.poly([[2, 12], [4, 2], [10, 2], [12, 12]], b); p.hl(2, 11, 12, a);
      p.emissive.push((q) => q.glow(7, 10, 10, '#ffd98a', 0.25)); break;
    case 'radio':
      p.rect(0, 2, 18, 11, a); p.dome(9, 3, 8, a); p.rect(2, 5, 9, 6, b); for (let y = 6; y < 11; y += 2) p.hl(2, 10, y, shade(b, -0.3)); p.circ(14, 7, 2, '#3a3a3a'); p.px(14, 10, '#e8c25a'); break;
    case 'map': {
      p.rect(0, 0, w, h, a); p.box(0, 0, w, h, shade(a, -0.4));
      p.poly([[8, 21], [12, 16], [10, 11], [16, 7], [22, 3], [26, 5], [22, 10], [24, 15], [18, 20]], '#cfdcb0');
      p.line(10, 19, 15, 13, b); p.line(15, 13, 20, 8, b); p.line(15, 13, 11, 10, b); for (const [x, y] of [[10, 19], [15, 13], [20, 8], [11, 10]]) p.px(x, y, '#c0392b'); break;
    }
    case 'train-model':
      p.rect(0, 2, 30, 6, a); p.rect(22, 0, 8, 2, a); p.hl(0, 29, 5, b); for (const x of [4, 10, 20, 26]) p.circ(x, 8, 1, '#2b2b2b'); p.rect(3, 3, 3, 2, '#2a3448'); p.rect(9, 3, 3, 2, '#2a3448'); break;
    case 'clock':
      p.circ(8, 8, 7, a); p.circ(8, 8, 6, b); p.vl(8, 4, 8, '#2b2b2b'); p.hl(8, 11, 8, '#2b2b2b'); break;
    case 'plaque':
      p.rect(0, 0, w, h, b); p.box(1, 1, w - 2, h - 2, a); drawText(p, 'WS', 4, 3, a); drawText(p, '50', 4, 9, a, { small: true }); p.circ(20, 8, 4, a); break;
    case 'thermos':
      p.rect(1, 2, 5, 11, a); p.rect(1, 0, 5, 2, b); p.hl(1, 5, 7, b); p.px(2, 4, shade(a, 0.3)); break;
  }
  if (!['rug', 'frame', 'cloth', 'poster', 'map', 'sign', 'ticket', 'magnet', 'truck-panel', 'scroll', 'plaque'].includes(def.kind)) outline(p, '#2b1f33');
  p.flushEmissive();
  return p;
}

export function itemCanvas(id: string): HTMLCanvasElement {
  const def = ITEM[id];
  return cached('item:' + id, () => paint(def));
}

/** Square icon (for inventory/reward UI), item centred and integer-scaled. */
export function itemIcon(id: string, box = 32): HTMLCanvasElement {
  return cached(`icon:${id}:${box}`, () => {
    const def = ITEM[id];
    const p = new P(box, box);
    if (def.category === 'wallpaper' || def.category === 'floor' || def.category === 'curtain') {
      const pat = def.category === 'wallpaper' ? wallpaperCanvas(id, box, box) : def.category === 'floor' ? floorCanvas(id, box, box) : curtainCanvas(id, box, box);
      p.blit(pat, 0, 0);
      p.box(0, 0, box, box, '#2b1f33');
      return p;
    }
    const src = itemCanvas(id);
    const s = Math.max(1, Math.floor(Math.min((box - 2) / src.width, (box - 2) / src.height)));
    const fit = Math.min((box - 2) / src.width, (box - 2) / src.height);
    const scale = s >= 1 && src.width * s <= box && src.height * s <= box ? s : fit;
    p.blitScaled(src, (box - src.width * scale) / 2, (box - src.height * scale) / 2, src.width * scale, src.height * scale);
    return p;
  });
}

// ---------- finishes ----------
export function wallpaperCanvas(id: string, w: number, h: number): HTMLCanvasElement {
  return cached(`wp:${id}:${w}:${h}`, () => {
    const [a, b, c, d] = ITEM[id].c;
    const p = new P(w, h);
    p.rect(0, 0, w, h, a);
    switch (id) {
      case 'wp-wood':
        for (let x = 0; x < w; x += 24) { p.rect(x, 0, 22, h, b); p.vl(x + 22, 0, h, c); p.box(x + 3, 4, 16, Math.max(4, h - 8), shade(b, -0.12)); }
        break;
      case 'wp-truck':
        for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { p.circ(x + 4, y + 4, 3, b); p.px(x + 4, y + 4, c); p.px(x + 2, y + 9, d); p.px(x + 6, y + 9, d); p.line(x + 4, y + 7, x + 4, y + 11, d); }
        for (let y = 14; y < h; y += 16) for (let x = 0; x < w; x += 4) p.px(x + ((y / 16) % 2) * 2, y, b);
        break;
      case 'wp-mughal':
        for (let y = 2; y < h; y += 12) for (let x = (y / 12) % 2 ? 6 : 0; x < w; x += 12) { p.px(x + 3, y + 1, b); p.px(x + 2, y + 2, b); p.px(x + 4, y + 2, b); p.px(x + 3, y + 3, b); p.px(x + 3, y + 4, c); p.px(x + 2, y + 5, c); p.px(x + 4, y + 5, c); }
        break;
      case 'wp-kashi':
        for (let y = 0; y < h; y += 10) for (let x = 0; x < w; x += 10) { p.box(x, y, 10, 10, c); p.rect(x + 4, y + 2, 2, 6, b); p.rect(x + 2, y + 4, 6, 2, b); p.px(x + 5, y + 5, a); }
        break;
      case 'wp-ajrak':
        for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { p.rect(x + 1, y + 1, 6, 6, b); p.rect(x + 3, y + 3, 2, 2, c); p.px(x, y, c); }
        break;
      case 'wp-pine':
        for (let x = 0; x < w; x += 6) { p.vl(x, 0, h, c); for (let y = (x * 7) % 13; y < h; y += 17) p.circ(x + 3, y, 1, b); }
        break;
      case 'wp-modern':
        for (let y = 0; y < h; y += 6) p.hl(0, w, y, b);
        for (let x = 0; x < w; x += 30) p.vl(x, 0, h, c);
        break;
    }
    return p;
  });
}
export function floorCanvas(id: string, w: number, h: number): HTMLCanvasElement {
  return cached(`fl:${id}:${w}:${h}`, () => {
    const [a, b] = ITEM[id].c;
    const p = new P(w, h);
    p.rect(0, 0, w, h, a);
    switch (id) {
      case 'fl-wood': for (let y = 0; y < h; y += 4) { p.hl(0, w, y, b); for (let x = (y * 3) % 23; x < w; x += 23) p.vl(x, y, y + 3, b); } break;
      case 'fl-tiles': for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) if (((x + y) / 6) % 2 === 0) p.rect(x, y, 6, 6, b); break;
      case 'fl-carpet': p.box(2, 1, w - 4, h - 2, b); for (let x = 8; x < w; x += 10) { p.px(x, Math.floor(h / 2), b); p.px(x + 1, Math.floor(h / 2) - 1, b); p.px(x + 1, Math.floor(h / 2) + 1, b); } break;
      case 'fl-chatai': for (let y = 0; y < h; y += 2) for (let x = (y % 4) ? 0 : 2; x < w; x += 4) p.rect(x, y, 2, 1, b); break;
      case 'fl-terrazzo': { let s = 7; for (let i = 0; i < (w * h) / 10; i++) { s = (s * 9301 + 49297) % 233280; const x = s % w; s = (s * 9301 + 49297) % 233280; const y = s % h; p.px(x, y, b); } break; }
    }
    return p;
  });
}
export function curtainCanvas(id: string, w: number, h: number): HTMLCanvasElement {
  return cached(`cu:${id}:${w}:${h}`, () => {
    const [a, b] = ITEM[id].c;
    const p = new P(w, h);
    for (let x = 0; x < w; x++) {
      const fold = Math.sin((x / w) * Math.PI * 4);
      p.vl(x, 0, h, fold > 0.3 ? shade(a, 0.12) : fold < -0.3 ? b : a);
    }
    if (id === 'cu-floral') for (let y = 4; y < h; y += 8) for (let x = (y % 16) ? 2 : 6; x < w; x += 8) { p.px(x, y, b); p.px(x + 1, y + 1, b); p.px(x - 1, y + 1, b); }
    if (id === 'cu-ajrak') for (let y = 2; y < h; y += 6) for (let x = 1; x < w; x += 6) p.rect(x, y, 2, 2, b);
    if (id === 'cu-lace') for (let y = 0; y < h; y += 3) for (let x = (y % 6) ? 1 : 0; x < w; x += 3) p.px(x, y, b);
    p.hl(0, w, 0, shade(a, -0.3));
    return p;
  });
}
