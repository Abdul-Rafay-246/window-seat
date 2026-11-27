import { P, Color, shade, mix, cached, hashStr } from './pixel';
import { SKIN, SKIN_SHADE } from './palette';
import type { Look, Critter } from '../data/types';

// ---------------------------------------------------------------------------
// Pixel characters (24x44 frames). Chibi-ish proportions like the reference:
// big heads, expressive dot eyes, a little blush, a dark unifying outline.
// ---------------------------------------------------------------------------

export type Frame = 'idle' | 'breathe' | 'blink' | 'wave' | 'walk0' | 'walk1' | 'walk2' | 'walk3';
export const CHAR_W = 24;
export const CHAR_H = 44;
const OUTLINE = '#2b1f33';

interface Body { H0: number; sh: number; hem: number; tx0: number; tx1: number; lean: number }

function body(look: Look): Body {
  const stout = look.age === 'elder' && look.g === 'm';
  switch (look.age) {
    case 'child': return { H0: 15, sh: 25, hem: 35, tx0: 9, tx1: 14, lean: 0 };
    case 'elder': return { H0: 7, sh: 17, hem: 32, tx0: stout ? 7 : 8, tx1: stout ? 16 : 15, lean: 1 };
    case 'young': return { H0: 6, sh: 16, hem: 31, tx0: 8, tx1: 15, lean: 0 };
    default: return { H0: 6, sh: 16, hem: 31, tx0: 8, tx1: 15, lean: 0 };
  }
}

export function paintCharacter(look: Look, frame: Frame): P {
  const p = new P(CHAR_W, CHAR_H);
  const skin = SKIN[look.skin ?? 2];
  const skinS = SKIN_SHADE[look.skin ?? 2];
  const hairC = look.hairC ?? (look.age === 'elder' ? '#d8d4cc' : '#2a1d1a');
  const topC = look.topC ?? '#d8cfb8';
  const topS = shade(topC, -0.18);
  const botC = look.botC ?? topC;
  const botS = shade(botC, -0.2);
  const b = body(look);
  const bob = frame === 'breathe' || frame === 'walk1' || frame === 'walk3' ? 1 : 0;
  const H0 = b.H0 + bob;
  const sh = b.sh + bob;
  const hem = b.hem + (look.top === 'frock' ? 2 : 0);
  const feet = 43;
  const tx0 = b.tx0, tx1 = b.tx1;
  const cx = 12;

  // --- back layers: long hair, dupatta tail, backpack ---
  if (look.hair === 'long' || look.hair === 'braid') {
    p.rect(8, H0 + 3, 8, look.hair === 'long' ? 14 : 8, hairC);
    if (look.hair === 'braid') for (let y = H0 + 10; y < H0 + 22; y++) p.px(15 + (y % 2), y, y % 3 ? hairC : shade(hairC, 0.2));
  }
  if (look.hat === 'dupatta') {
    const dc = look.hatC ?? '#e9a6c0';
    p.rect(7, H0 + 2, 10, sh - H0 + 8, shade(dc, -0.1));
  }
  if (look.acc === 'backpack') {
    p.rect(tx1 - 1, sh + 1, 5, 11, '#b5653f');
    p.rect(tx1, sh + 2, 4, 2, '#cf8257');
    p.rect(tx1 + 1, sh + 6, 3, 3, '#8f4c2f');
  }
  if (look.acc === 'net') {
    p.line(tx1 + 3, sh - 8, tx1 - 2, feet - 6, '#8a6a48');
    for (let y = sh - 6; y < sh + 6; y += 2) for (let x = tx1; x < tx1 + 6; x += 2) p.px(x + (y % 4 ? 1 : 0), y, '#cfc6a8');
  }

  // --- legs & shoes ---
  const legTop = look.top === 'shirt' || look.top === 'jacket' || look.top === 'uniform' || look.top === 'sweater' ? sh + 10 : hem;
  let lOff = 0, rOff = 0;
  if (frame === 'walk0') { lOff = -1; rOff = 1; }
  if (frame === 'walk2') { lOff = 1; rOff = -1; }
  const bot = look.bot ?? (look.top === 'kameez' || look.top === 'kurta' || look.top === 'frock' ? 'shalwar' : 'trousers');
  if (bot === 'shalwar') {
    p.rect(tx0 + 1, legTop, tx1 - tx0 - 1, feet - 2 - legTop, botC);
    p.vl(cx, legTop + 2, feet - 3, botS);
    p.rect(tx0 + 1 + lOff, feet - 4, 3, 2, botS);
    p.rect(tx1 - 3 + rOff, feet - 4, 3, 2, botS);
    if (lOff || rOff) { p.rect(tx0 + 1, feet - 6, tx1 - tx0 - 1, 2, botC); }
  } else if (bot === 'skirt') {
    p.rect(tx0, legTop, tx1 - tx0 + 1, feet - 4 - legTop, botC);
    p.rect(tx0 - 1, feet - 7, tx1 - tx0 + 3, 3, botS);
    p.rect(tx0 + 2 + lOff, feet - 4, 2, 2, skin);
    p.rect(tx1 - 3 + rOff, feet - 4, 2, 2, skin);
  } else {
    const lc = bot === 'jeans' ? (look.botC ?? '#3f5b86') : botC;
    p.rect(tx0 + 1 + lOff, legTop, 3, feet - 2 - legTop, lc);
    p.rect(tx1 - 3 + rOff, legTop, 3, feet - 2 - legTop, lc);
    p.vl(tx0 + 3 + lOff, legTop, feet - 3, shade(lc, -0.2));
    p.rect(tx0 + 1, legTop, tx1 - tx0 - 1, 2, lc);
  }
  const shoe = look.age === 'child' ? '#c0453a' : bot === 'jeans' ? '#e8e4dc' : '#5a3a26';
  p.rect(tx0 + lOff, feet - 2, 4, 2, shoe);
  p.rect(tx1 - 3 + rOff, feet - 2, 4, 2, shoe);

  // --- torso ---
  const top = look.top ?? 'kameez';
  const torsoBottom = top === 'shirt' || top === 'jacket' || top === 'uniform' || top === 'sweater' ? sh + 10 : hem;
  for (let y = sh; y < torsoBottom; y++) {
    const flare = top === 'frock' && y > sh + 8 ? Math.min(3, Math.floor((y - sh - 8) / 3)) : top === 'kameez' && y > sh + 10 ? 1 : 0;
    p.hl(tx0 - flare, tx1 + flare, y, topC);
    p.px(tx1 + flare, y, topS);
  }
  if (top === 'kameez' || top === 'kurta' || top === 'frock') {
    p.vl(cx, sh + 1, sh + 6, topS); // placket
    if (look.pattern) for (let y = sh + 1; y < sh + 7; y += 2) { p.px(cx - 1, y, look.pattern); p.px(cx + 1, y + 1, look.pattern); }
    if (look.pattern && top === 'frock') for (let x = tx0 - 2; x <= tx1 + 2; x += 2) p.px(x, hem - 2, look.pattern);
    p.px(tx0, hem - 1, topS); p.px(tx1, hem - 1, topS);
  }
  if (top === 'sweater') for (let y = sh + 2; y < torsoBottom; y += 2) for (let x = tx0; x <= tx1; x += 2) p.px(x + (y % 4 ? 1 : 0), y, topS);
  if (top === 'uniform') {
    p.rect(tx0, sh + 8, tx1 - tx0 + 1, 2, shade(topC, -0.35));
    for (let y = sh + 1; y < sh + 8; y += 2) p.px(cx, y, '#e8c25a');
    p.px(tx0 + 1, sh + 1, '#e8c25a');
  }
  if (top === 'jacket') {
    const jc = look.vest ?? '#3f7f7a';
    p.rect(tx0 - 1, sh, 3, 11, jc);
    p.rect(tx1 - 1, sh, 3, 11, shade(jc, -0.12));
  }
  if (look.vest && top !== 'jacket') {
    p.rect(tx0, sh, 3, 11, look.vest);
    p.rect(tx1 - 2, sh, 3, 11, shade(look.vest, -0.12));
    p.px(tx0 + 2, sh + 3, shade(look.vest, 0.3));
  }
  if (look.acc === 'ajrak' || look.shawl) {
    const sc = look.acc === 'ajrak' ? '#8e2b2b' : look.shawl!;
    for (let i = 0; i < 12; i++) p.rect(tx0 - 1 + i * 0.6, sh + i, 4, 1, sc);
    p.rect(tx0 - 1, sh, tx1 - tx0 + 3, 2, sc);
    if (look.acc === 'ajrak') for (let i = 0; i < 12; i += 2) { p.px(tx0 + i * 0.6, sh + i, '#2f4f8f'); p.px(tx0 + 1 + i * 0.6, sh + i + 1, '#f2e6d0'); }
  }

  // --- arms ---
  const armC = top === 'jacket' ? (look.vest ?? '#3f7f7a') : topC;
  const armS = shade(armC, -0.15);
  const handY = sh + 10;
  // left arm (viewer's left)
  const holdsFront = look.acc === 'books' || look.acc === 'map' || look.acc === 'paper' || look.acc === 'camera' || look.acc === 'fruit' || look.acc === 'basket';
  if (holdsFront) {
    p.rect(tx0 - 2, sh + 1, 2, 7, armC);
    p.rect(tx0, sh + 7, 3, 2, armS);
  } else {
    p.rect(tx0 - 2, sh + 1, 2, 9, armC);
    p.rect(tx0 - 2, handY, 2, 2, skin);
  }
  // right arm
  if (frame === 'wave') {
    p.rect(tx1 + 1, sh - 4, 2, 6, armC);
    p.rect(tx1 + 2, sh - 9, 2, 6, armC);
    p.rect(tx1 + 2, sh - 12, 3, 3, skin);
  } else if (holdsFront) {
    p.rect(tx1 + 1, sh + 1, 2, 7, armS);
    p.rect(tx1 - 2, sh + 7, 3, 2, armS);
  } else {
    p.rect(tx1 + 1, sh + 1, 2, 9, armS);
    p.rect(tx1 + 1, handY, 2, 2, skin);
  }

  // --- accessories ---
  const L = tx0 - 2, R = tx1 + 1;
  switch (look.acc) {
    case 'books':
      p.rect(tx0, sh + 4, 8, 2, '#b0413e'); p.rect(tx0 + 1, sh + 6, 7, 2, '#3f6fa8'); p.rect(tx0, sh + 8, 8, 1, '#e8c25a');
      p.rect(tx0, sh + 6, 1, 2, '#f2ead8'); break;
    case 'map':
    case 'paper':
      p.rect(tx0 - 1, sh + 3, 10, 7, '#efe6cf'); p.hl(tx0, tx0 + 7, sh + 5, '#9b8f78'); p.hl(tx0, tx0 + 5, sh + 7, '#9b8f78');
      if (look.acc === 'map') { p.px(tx0 + 3, sh + 4, '#c0453a'); p.line(tx0 + 1, sh + 8, tx0 + 7, sh + 4, '#5f8f6a'); }
      break;
    case 'camera':
      p.line(tx0, sh, tx1, sh + 4, '#2b2b2b'); p.rect(tx0 + 1, sh + 5, 7, 4, '#2f2f36'); p.rect(tx0 + 3, sh + 6, 3, 2, '#7fa8c8'); break;
    case 'fruit':
    case 'basket':
      p.rect(tx0 - 1, sh + 5, 10, 5, '#a87a46'); p.hl(tx0 - 1, tx0 + 8, sh + 7, '#8a5f33');
      for (let i = 0; i < 4; i++) p.circ(tx0 + 1 + i * 2, sh + 4, 1, look.acc === 'fruit' ? '#f2a031' : '#e05a5a'); break;
    case 'stick':
      p.vl(L, handY - 2, feet - 1, '#7a5a3a'); p.px(L + 1, handY - 2, '#7a5a3a'); break;
    case 'umbrella':
      p.vl(R + 1, handY - 6, feet - 2, '#3a3a44'); p.rect(R, handY - 4, 3, 10, '#2f4f8f'); p.px(R + 1, feet - 2, '#3a3a44'); break;
    case 'bag':
      p.line(tx0 + 1, sh, tx1, sh + 9, '#6b4a2f'); p.rect(R - 1, sh + 9, 5, 5, '#8a5f3a'); p.hl(R - 1, R + 3, sh + 10, '#a5774c'); break;
    case 'briefcase':
      p.rect(R - 1, handY + 1, 6, 5, '#6b3f26'); p.hl(R, R + 3, handY, '#4a2b1a'); break;
    case 'pot':
      p.circ(R + 1, handY + 2, 3, '#2f6fb0'); p.hl(R - 1, R + 3, handY - 1, '#f2ede2'); p.px(R, handY + 2, '#f2ede2'); break;
    case 'tea':
      p.rect(R, handY - 2, 3, 3, '#f2ede2'); p.px(R + 1, handY - 2, '#c98b5a'); p.px(R + 1, handY - 5, '#ffffff'); p.px(R + 2, handY - 7, '#ffffff'); break;
    case 'flowers':
      p.vl(R + 1, handY - 4, handY + 1, '#4f8a44');
      for (const [dx, dy, c] of [[0, -6, '#e8503a'], [2, -5, '#f2b02f'], [-1, -4, '#f2b02f'], [1, -7, '#e86aa0']] as const) p.rect(R + 1 + dx, handY + dy, 2, 2, c);
      break;
    case 'kite':
      p.line(R + 1, handY, R + 4, 1, '#ffffff');
      p.poly([[R + 4, 0], [R + 7, 3], [R + 4, 7], [R + 1, 3]], '#e8503a'); p.vl(R + 4, 0, 7, '#f2d24a'); break;
    case 'rabab':
      p.line(tx0, sh + 12, tx1 + 3, sh - 2, '#6b4329'); p.circ(tx0 + 2, sh + 10, 3, '#8a5a36'); p.circ(tx0 + 2, sh + 10, 1, '#e8dcc0'); break;
    case 'ball':
      p.circ(L, handY - 1, 3, '#f4f2ec'); p.px(L, handY - 1, '#2b2b2b'); p.px(L - 2, handY - 2, '#2b2b2b'); p.px(L + 1, handY + 1, '#2b2b2b'); break;
    case 'lantern':
      p.vl(R + 1, handY + 1, handY + 2, '#3a3a3a'); p.rect(R - 1, handY + 3, 5, 5, '#c0453a'); p.rect(R, handY + 4, 3, 3, '#ffd98a'); break;
    case 'bat':
      p.line(R + 1, handY, R + 5, sh - 6, '#d8b880'); p.line(R + 2, handY, R + 6, sh - 6, '#c9a66a'); p.line(R, handY + 1, R + 1, handY + 3, '#3a3a3a'); break;
    case 'hockey':
      p.vl(R + 2, sh - 2, feet - 3, '#a8784a'); p.rect(R, feet - 3, 3, 2, '#a8784a'); break;
    case 'net':
      p.vl(R + 1, sh - 6, handY + 1, '#8a6a48'); break;
  }

  // --- head ---
  const hx = 8 + b.lean, hy = H0;
  p.rect(hx, hy + 1, 8, 8, skin);
  p.rect(hx + 1, hy, 6, 10, skin);
  p.px(hx + 7, hy + 8, skinS);
  p.rect(cx - 1 + b.lean, sh - 1, 2, 1, skinS); // neck
  // ears
  p.px(hx - 1, hy + 5, skin);
  p.px(hx + 8, hy + 5, skinS);

  // --- hair ---
  const hc = hairC, hcl = shade(hairC, 0.18);
  switch (look.hair ?? 'short') {
    case 'short': p.rect(hx, hy - 1, 8, 3, hc); p.rect(hx, hy + 2, 1, 2, hc); p.rect(hx + 7, hy + 2, 1, 2, hc); p.px(hx + 2, hy - 1, hcl); break;
    case 'side': p.rect(hx, hy - 1, 8, 3, hc); p.rect(hx, hy + 2, 3, 1, hc); p.rect(hx, hy + 2, 1, 3, hc); p.rect(hx + 7, hy + 2, 1, 3, hc); p.px(hx + 4, hy - 1, hcl); break;
    case 'messy': p.rect(hx - 1, hy - 1, 10, 3, hc); p.px(hx, hy - 2, hc); p.px(hx + 4, hy - 2, hc); p.px(hx + 7, hy - 2, hc); p.rect(hx - 1, hy + 2, 1, 3, hc); p.rect(hx + 8, hy + 2, 1, 3, hc); break;
    case 'curly': for (let x = hx - 1; x < hx + 9; x += 2) { p.circ(x + 1, hy, 1, hc); } p.rect(hx - 1, hy + 1, 2, 4, hc); p.rect(hx + 7, hy + 1, 2, 4, hc); break;
    case 'bun': p.rect(hx, hy - 1, 8, 3, hc); p.circ(cx + b.lean, hy - 3, 2, hc); p.rect(hx, hy + 2, 1, 4, hc); p.rect(hx + 7, hy + 2, 1, 4, hc); break;
    case 'long':
    case 'braid': p.rect(hx - 1, hy - 1, 10, 3, hc); p.rect(hx - 1, hy + 2, 2, 8, hc); p.rect(hx + 7, hy + 2, 2, 8, hc); p.rect(hx + 1, hy + 2, 3, 1, hc); p.px(hx + 3, hy - 1, hcl); break;
    case 'bald': p.rect(hx, hy + 2, 1, 3, hc); p.rect(hx + 7, hy + 2, 1, 3, hc); p.px(hx + 2, hy, shade(skin, 0.15)); break;
  }

  // --- headwear ---
  const hatC = look.hatC;
  switch (look.hat) {
    case 'jinnah': { const c = hatC ?? '#5a5a5e'; p.rect(hx, hy - 3, 8, 4, c); p.hl(hx, hx + 7, hy - 3, shade(c, 0.15)); for (let x = hx; x < hx + 8; x += 2) p.px(x, hy - 2, shade(c, -0.15)); break; }
    case 'pakol':
    case 'chitrali': { const c = hatC ?? '#c9b79a'; p.rect(hx - 1, hy - 2, 10, 3, c); p.rect(hx, hy - 4, 8, 2, shade(c, 0.1)); p.hl(hx - 1, hx + 8, hy, shade(c, -0.2)); break; }
    case 'sindhi': { const c = hatC ?? '#b0302c'; p.rect(hx, hy - 4, 8, 5, c); p.rect(hx + 3, hy - 1, 2, 2, skin); for (let x = hx; x < hx + 8; x += 2) { p.px(x, hy - 3, '#f2d24a'); p.px(x + 1, hy - 2, '#ffffff'); } break; }
    case 'turban': { const c = hatC ?? '#f2efe6'; p.rect(hx - 1, hy - 4, 10, 5, c); for (let i = 0; i < 4; i++) p.line(hx - 1, hy - 3 + i, hx + 8, hy - 4 + i, shade(c, -0.12)); p.rect(hx + 7, hy - 6, 3, 3, c); break; }
    case 'dupatta': { const c = hatC ?? '#e9a6c0'; p.rect(hx - 1, hy - 2, 10, 4, c); p.rect(hx - 2, hy + 1, 2, 10, c); p.rect(hx + 8, hy + 1, 2, 9, shade(c, -0.1)); p.line(hx - 2, hy + 10, tx1 + 1, sh + 6, c); p.line(hx - 2, hy + 11, tx1 + 1, sh + 7, shade(c, -0.1)); break; }
    case 'hijab': { const c = hatC ?? '#4f6f9f'; p.rect(hx - 1, hy - 2, 10, 4, c); p.rect(hx - 2, hy + 1, 2, 9, c); p.rect(hx + 8, hy + 1, 2, 9, shade(c, -0.1)); p.rect(hx - 1, hy + 9, 10, sh - hy - 7, c); break; }
    case 'cap': { const c = hatC ?? '#c0453a'; p.rect(hx, hy - 2, 8, 3, c); p.rect(hx + 5, hy, 6, 1, shade(c, -0.2)); p.px(hx + 3, hy - 2, shade(c, 0.2)); break; }
    case 'beanie': { const c = hatC ?? '#3f6fa8'; p.rect(hx - 1, hy - 3, 10, 5, c); for (let x = hx - 1; x < hx + 9; x += 2) p.px(x, hy + 1, shade(c, -0.2)); p.px(cx, hy - 4, '#f2ede2'); break; }
    case 'straw': { const c = hatC ?? '#e1c27a'; p.rect(hx - 3, hy, 14, 2, c); p.rect(hx + 1, hy - 3, 6, 3, c); p.hl(hx + 1, hx + 6, hy - 1, '#a8402f'); break; }
  }

  // --- face ---
  const ey = hy + 4 + (look.hat === 'jinnah' || look.hat === 'sindhi' || look.hat === 'turban' ? 1 : 0);
  const eye = '#231a22';
  if (frame === 'blink') {
    p.px(hx + 2, ey + 1, eye); p.px(hx + 5, ey + 1, eye);
  } else {
    p.rect(hx + 2, ey, 1, 2, eye); p.rect(hx + 5, ey, 1, 2, eye);
    p.px(hx + 2, ey, '#5a4a5a');
  }
  if (look.age !== 'elder' || look.g === 'f') { p.px(hx + 1, ey + 2, '#ec9a9a'); p.px(hx + 6, ey + 2, '#ec9a9a'); }
  if (look.glasses) { p.box(hx + 1, ey - 1, 3, 4, '#3a3040'); p.box(hx + 4, ey - 1, 3, 4, '#3a3040'); }
  const beard = look.beard ?? 'none';
  if (beard === 'beard' || beard === 'white') {
    const bc = beard === 'white' ? '#ece8e0' : shade(hairC, 0.05);
    p.rect(hx, ey + 3, 8, 3, bc); p.rect(hx + 1, ey + 6, 6, 1, bc); p.px(hx + 3, ey + 4, '#7a3a3a'); p.px(hx + 4, ey + 4, '#7a3a3a');
  } else if (beard === 'mustache') {
    p.rect(hx + 2, ey + 3, 4, 1, shade(hairC, 0.05)); p.px(hx + 3, ey + 4, '#a0524a');
  } else {
    p.px(hx + 3, ey + 3, '#b0605a'); p.px(hx + 4, ey + 3, '#b0605a');
  }

  // --- unify with an outline ---
  outline(p, OUTLINE);
  return p;
}

export function outline(p: P, c: Color) {
  const img = p.ctx.getImageData(0, 0, p.w, p.h);
  const d = img.data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && d[(y * p.w + x) * 4 + 3] > 0;
  const marks: number[] = [];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) marks.push(x, y);
  p.ctx.fillStyle = c;
  for (let i = 0; i < marks.length; i += 2) p.ctx.fillRect(marks[i], marks[i + 1], 1, 1);
}

export const IDLE_FRAMES: Frame[] = ['idle', 'breathe', 'idle', 'blink', 'breathe', 'wave'];
export const ALL_FRAMES: Frame[] = ['idle', 'breathe', 'blink', 'wave', 'walk0', 'walk1', 'walk2', 'walk3'];

/** Horizontal spritesheet: one frame per ALL_FRAMES entry. */
export function characterSheet(key: string, look: Look): HTMLCanvasElement {
  return cached('char:' + key, () => {
    const sheet = new P(CHAR_W * ALL_FRAMES.length, CHAR_H);
    ALL_FRAMES.forEach((f, i) => sheet.blit(paintCharacter(look, f), i * CHAR_W, 0));
    return sheet;
  });
}

export function portrait(key: string, look: Look, scale = 1): HTMLCanvasElement {
  return cached(`portrait:${key}:${scale}`, () => {
    const f = paintCharacter(look, 'idle');
    const p = new P(24 * scale, 26 * scale);
    p.ctx.drawImage(f.canvas, 0, 0, 24, 26, 0, 0, 24 * scale, 26 * scale);
    return p;
  });
}

export const PLAYER_LOOK: Look = {
  g: 'm', age: 'young', skin: 2, hair: 'messy', hairC: '#2a1d1a', hat: 'cap', hatC: '#d9a43a',
  top: 'jacket', topC: '#efe6cf', vest: '#2f7f7a', bot: 'jeans', botC: '#3f5b86', acc: 'backpack',
};

// ---------- critters ----------
export function critterFrames(kind: Critter): HTMLCanvasElement[] {
  return [0, 1].map((f) =>
    cached(`critter:${kind}:${f}`, () => {
      const p = new P(16, 12);
      switch (kind) {
        case 'cat': {
          const c = '#2a2530';
          p.rect(4, 6, 8, 4, c); p.rect(2, 3, 5, 5, c); p.px(2, 2, c); p.px(6, 2, c);
          p.px(3, 5, '#e8d26a'); p.px(5, 5, '#e8d26a');
          p.rect(4, 10, 1, 2, c); p.rect(10, 10, 1, 2, c);
          if (f === 0) { p.vl(12, 3, 7, c); p.px(13, 3, c); } else { p.line(12, 7, 15, 4, c); }
          break;
        }
        case 'crows':
        case 'pigeons':
        case 'sparrows': {
          const c = kind === 'crows' ? '#2b2b33' : kind === 'pigeons' ? '#8f95a6' : '#9a7350';
          const c2 = kind === 'crows' ? '#6b6b78' : kind === 'pigeons' ? '#6aa08f' : '#5a4030';
          const s = kind === 'sparrows' ? 0 : 1;
          if (f === 0) { p.rect(5, 6 - s, 6 + s, 4, c); p.rect(10 + s, 4 - s, 3, 3, c); p.px(13 + s, 5 - s, '#e8a23a'); p.px(11 + s, 5 - s, '#ffffff'); p.rect(3 - s, 7, 3, 2, c); p.rect(7, 7, 2, 1, c2); }
          else { p.rect(5, 7, 6 + s, 3, c); p.rect(10 + s, 8, 3, 3, c); p.px(13 + s, 10, '#e8a23a'); p.rect(3 - s, 6, 3, 2, c); p.rect(7, 7, 2, 1, c2); }
          p.vl(7, 10, 11, '#d08a3a'); p.vl(9, 10, 11, '#d08a3a');
          break;
        }
        case 'goat': {
          const c = '#efe9dc';
          p.rect(3, 4, 9, 5, c); p.rect(11, 1, 4, 4, c); p.px(14, 0, '#8a7a6a'); p.px(12, 0, '#8a7a6a');
          p.rect(3, 4, 3, 2, '#6b4a3a');
          p.vl(4, 9, 11, c); p.vl(10, 9, 11, c); p.vl(f ? 6 : 5, 9, 11, c); p.vl(f ? 9 : 8, 9, 11, c);
          p.px(13, 2, '#2b2b2b');
          if (f) p.px(15, 4, '#5a8a44');
          break;
        }
        case 'dog': {
          const c = '#c99a62';
          p.rect(3, 5, 9, 4, c); p.rect(11, 2, 4, 4, c); p.px(11, 1, shade(c, -0.3)); p.px(14, 4, '#2b2b2b');
          p.vl(4, 9, 11, c); p.vl(10, 9, 11, c);
          if (f === 0) p.line(3, 5, 1, 2, c); else p.line(3, 5, 0, 4, c);
          break;
        }
        case 'parrots': {
          const c = '#4fae4a';
          p.rect(6, 3, 4, 6, c); p.rect(7, 1, 3, 3, c); p.px(10, 2, '#e8503a'); p.px(10, 3, '#e8503a'); p.px(8, 2, '#2b2b2b');
          p.line(7, 9, 5 + f, 12, '#3f8f4a'); p.hl(4, 12, 10, '#6b4a2f');
          break;
        }
      }
      outline(p, mix(OUTLINE, '#000000', 0.2));
      return p;
    }),
  );
}

export function lookKey(look: Look) {
  return hashStr(JSON.stringify(look)).toString(36);
}
