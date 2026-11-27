import { P, Color, mix, shade, rng, cached } from './pixel';

// ---------------------------------------------------------------------------
// Pixel-art landmarks of Pakistan. Each painter draws into its own canvas,
// bottom-anchored (ground line = canvas bottom). Shared helpers keep the
// architectural vocabulary (pointed arches, onion domes, chhatris, crenels)
// consistent across all of them.
// ---------------------------------------------------------------------------

export function archOpening(p: P, x: number, y: number, w: number, h: number, c: Color) {
  const half = w / 2;
  const a = Math.ceil(half);
  for (let i = 0; i < h; i++) {
    let hw = half;
    if (i < a) hw = half * Math.sin(((i + 1) / a) * (Math.PI / 2));
    const xs = Math.round(x + half - hw);
    const xe = Math.round(x + half + hw);
    p.rect(xs, y + i, Math.max(1, xe - xs), 1, c);
  }
}
function crenels(p: P, x: number, y: number, w: number, c: Color, step = 4) {
  for (let i = 0; i < w; i += step) p.rect(x + i, y - 2, Math.min(2, w - i), 2, c);
}
function bricks(p: P, x: number, y: number, w: number, h: number, c: Color, seed = 1) {
  const r = rng(seed);
  for (let j = 1; j < h; j += 3)
    for (let i = (j % 6 === 1 ? 0 : 2); i < w; i += 4) if (r.chance(0.55)) p.px(x + i, y + j, c);
}
function minaret(p: P, cx: number, baseY: number, h: number, w: number, c: Color, band: Color, cap: Color, capStyle: 'chhatri' | 'pencil' | 'dome' = 'chhatri') {
  const x = Math.round(cx - w / 2);
  p.rect(x, baseY - h, w, h, c);
  p.rect(x + w - 1, baseY - h, 1, h, shade(c, -0.15));
  for (let k = baseY - Math.round(h * 0.33); k > baseY - h; k -= Math.max(6, Math.round(h * 0.3))) p.rect(x - 1, k, w + 2, 1, band);
  const top = baseY - h;
  if (capStyle === 'pencil') {
    for (let i = 0; i < w + 4; i++) p.hl(cx - Math.max(0, Math.round((w - i * 0.5) / 2)), cx + Math.max(0, Math.round((w - i * 0.5) / 2)), top - i, cap);
    p.vl(cx, top - w - 6, top - w - 2, cap);
  } else if (capStyle === 'dome') {
    p.dome(cx, top, Math.max(2, Math.round(w / 2) + 1), cap);
    p.vl(cx, top - w - 3, top - w, cap);
  } else {
    p.rect(x - 1, top - 1, w + 2, 1, band);
    p.rect(x, top - 4, 1, 3, band);
    p.rect(x + w - 1, top - 4, 1, 3, band);
    p.rect(x - 1, top - 5, w + 2, 1, band);
    p.dome(cx, top - 5, Math.max(2, Math.round(w / 2)), cap);
    p.px(cx, top - 5 - Math.round(w / 2) - 2, cap);
  }
}
function chhatri(p: P, cx: number, baseY: number, r: number, pillar: Color, dome: Color) {
  p.rect(cx - r, baseY - 1, r * 2 + 1, 1, pillar);
  p.vl(cx - r + 1, baseY - r - 1, baseY - 1, pillar);
  p.vl(cx + r - 1, baseY - r - 1, baseY - 1, pillar);
  p.rect(cx - r - 1, baseY - r - 2, r * 2 + 3, 1, pillar);
  p.dome(cx, baseY - r - 3, r, dome);
  p.px(cx, baseY - r * 2 - 4, dome);
}
function water(p: P, x: number, y: number, w: number, h: number, c: Color, seed = 3) {
  p.rect(x, y, w, h, c);
  const r = rng(seed);
  for (let k = 0; k < (w * h) / 18; k++) {
    const xx = x + r.int(0, w - 4), yy = y + r.int(1, h - 1);
    p.hl(xx, xx + r.int(1, 4), yy, shade(c, 0.25));
  }
}
function hill(p: P, x0: number, x1: number, baseY: number, h: number, c: Color, seed = 5) {
  const r = rng(seed);
  const ph = r.next() * 6;
  p.ridge(x0, x1, baseY + 1, (x) => {
    const t = (x - x0) / (x1 - x0);
    return Math.sin(t * Math.PI) * h + Math.sin(t * 9 + ph) * 2 + Math.sin(t * 23 + ph) * 1;
  }, c, shade(c, 0.12));
}
function pine(p: P, cx: number, baseY: number, h: number, c: Color) {
  p.vl(cx, baseY - 2, baseY, '#4a3423');
  for (let i = 0; i < h; i++) {
    const w = Math.round(((h - i) / h) * (h * 0.35)) + ((i % 4) === 0 ? 1 : 0);
    p.hl(cx - w, cx + w, baseY - 2 - i, i % 4 === 1 ? shade(c, 0.12) : c);
  }
}
function cypress(p: P, cx: number, baseY: number, h: number, c: Color) {
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const w = Math.round(Math.sin(Math.min(1, (1 - t) * 1.3) * Math.PI * 0.5) * 2.4);
    p.hl(cx - w, cx + w, baseY - i, i % 3 ? c : shade(c, 0.1));
  }
}

type Painter = (p: P) => void;
export interface LandmarkDef {
  name: string;
  city: string;
  w: number;
  h: number;
  quiz?: boolean;
  fact: string;
  paint: Painter;
}

const WHITE = '#f4f1ea', WHITE_S = '#d7d2c8', MARBLE = '#efe9dd';
const RED = '#b25a3c', RED_S = '#8b412c', RED_L = '#c9714f';

export const LANDMARKS: Record<string, LandmarkDef> = {
  'mazar-quaid': {
    name: 'Mazar-e-Quaid', city: 'karachi', w: 100, h: 64, quiz: true,
    fact: 'The white marble mausoleum of Quaid-e-Azam Muhammad Ali Jinnah, finished in the 1970s.',
    paint: (p) => {
      p.rect(4, 58, 92, 6, '#cfcac0');
      p.rect(10, 55, 80, 3, '#ddd8ce');
      p.rect(24, 24, 52, 31, WHITE);
      p.rect(64, 24, 12, 31, WHITE_S);
      p.rect(22, 22, 56, 3, MARBLE);
      for (const ax of [28, 66]) archOpening(p, ax, 31, 6, 20, '#7d8a8f');
      archOpening(p, 39, 28, 22, 27, '#5d6b72');
      archOpening(p, 42, 31, 16, 24, '#3f4c55');
      for (let i = 43; i < 58; i += 3) p.vl(i, 38, 54, '#56646d');
      p.dome(50, 22, 19, WHITE, '#ffffff');
      for (let i = 0; i < 19; i++) p.px(50 + Math.round(Math.sqrt(19 * 19 - i * i)) - 2, 22 - i, WHITE_S);
      p.vl(50, 0, 3, '#c8c2b6');
      p.rect(0, 62, 100, 2, '#7da15a');
    },
  },
  'frere-hall': {
    name: 'Frere Hall', city: 'karachi', w: 90, h: 64, quiz: true,
    fact: 'A Venetian-Gothic hall of yellow Jungshahi stone, built in 1865 among Karachi gardens.',
    paint: (p) => {
      const s = '#e1c48d', sd = '#bf9f69', rf = '#8a5a46';
      p.rect(8, 34, 74, 30, s);
      p.rect(66, 34, 16, 30, sd);
      p.tri(6, 34, 26, 20, 46, 34, rf);
      p.tri(44, 34, 64, 22, 84, 34, rf);
      p.rect(36, 12, 16, 52, s);
      p.rect(48, 12, 4, 52, sd);
      p.tri(34, 12, 44, -2, 54, 12, rf);
      p.vl(44, -2, 1, rf);
      for (let x = 12; x < 80; x += 8) if (x < 34 || x > 54) archOpening(p, x, 42, 4, 12, '#5a4a52');
      archOpening(p, 40, 20, 8, 10, '#5a4a52');
      archOpening(p, 40, 44, 8, 20, '#4a3a40');
      p.circ(44, 32, 3, '#f4ead0');
      p.rect(0, 62, 90, 2, '#6f9a52');
    },
  },
  'minar-pakistan': {
    name: 'Minar-e-Pakistan', city: 'lahore', w: 50, h: 104, quiz: true,
    fact: 'Built where the Lahore Resolution was passed on 23 March 1940.',
    paint: (p) => {
      const c = '#ebe6dc', sd = '#c9c2b5';
      // flower-like base
      p.rect(2, 96, 46, 8, '#d9d2c4');
      for (const [x, w] of [[4, 8], [38, 8], [14, 6], [30, 6]] as const) p.tri(x, 96, x + w / 2, 84, x + w, 96, c);
      p.rect(10, 90, 30, 6, c);
      // shaft tapering
      for (let y = 20; y < 90; y++) {
        const t = (y - 20) / 70;
        const hw = Math.round(3 + t * 4);
        p.hl(25 - hw, 25 + hw, y, c);
        p.px(25 + hw, y, sd);
      }
      for (const y of [44, 64]) p.rect(18, y, 15, 2, '#dcd5c8');
      p.rect(19, 30, 13, 2, '#dcd5c8');
      p.dome(25, 20, 5, c, '#ffffff');
      p.vl(25, 6, 14, '#b9b2a6');
      p.rect(0, 102, 50, 2, '#79a05a');
    },
  },
  badshahi: {
    name: 'Badshahi Mosque', city: 'lahore', w: 124, h: 68, quiz: true,
    fact: 'Commissioned by Emperor Aurangzeb in 1671; red sandstone with white marble domes.',
    paint: (p) => {
      p.rect(0, 58, 124, 10, RED_S);
      crenels(p, 0, 58, 124, RED_S, 5);
      p.rect(22, 34, 80, 26, RED);
      p.rect(22, 34, 80, 2, MARBLE);
      for (let x = 26; x < 100; x += 9) if (x < 50 || x > 68) archOpening(p, x, 42, 5, 14, '#5c2a24');
      p.rect(48, 24, 28, 36, RED_L);
      p.box(48, 24, 28, 36, MARBLE);
      archOpening(p, 53, 30, 18, 30, '#4a221d');
      archOpening(p, 56, 34, 12, 26, '#6a3027');
      p.onion(62, 26, 11, MARBLE, '#ffffff', '#c9a24a');
      p.onion(40, 34, 7, MARBLE, '#ffffff', '#c9a24a');
      p.onion(84, 34, 7, MARBLE, '#ffffff', '#c9a24a');
      chhatri(p, 50, 24, 2, MARBLE, MARBLE);
      chhatri(p, 74, 24, 2, MARBLE, MARBLE);
      minaret(p, 6, 66, 52, 6, RED, MARBLE, MARBLE);
      minaret(p, 118, 66, 52, 6, RED, MARBLE, MARBLE);
      minaret(p, 18, 58, 30, 3, RED, MARBLE, MARBLE);
      minaret(p, 106, 58, 30, 3, RED, MARBLE, MARBLE);
    },
  },
  'faisal-mosque': {
    name: 'Faisal Mosque', city: 'islamabad', w: 124, h: 80, quiz: true,
    fact: 'Designed by Vedat Dalokay to evoke a Bedouin tent at the foot of the Margalla Hills.',
    paint: (p) => {
      const c = '#f2f2ee', s1 = '#cfd2d4', s2 = '#b8bcc0';
      p.rect(10, 70, 104, 10, '#d9d6cf');
      p.poly([[30, 70], [62, 34], [94, 70]], c);
      p.poly([[62, 34], [94, 70], [76, 70]], s1);
      p.poly([[30, 70], [62, 34], [44, 70]], s2);
      p.line(62, 34, 62, 70, s1);
      p.rect(52, 60, 20, 10, '#8fa2b0');
      for (let x = 54; x < 72; x += 3) p.vl(x, 61, 69, '#6f8291');
      const mins: [number, number, number][] = [[10, 74, 66], [114, 74, 66], [24, 70, 52], [100, 70, 52]];
      for (const [x, b, h] of mins) {
        p.rect(x - 1, b - h, 3, h, c);
        p.vl(x + 1, b - h, b, s1);
        p.rect(x - 2, b - Math.round(h * 0.62), 5, 2, s1);
        p.tri(x - 1, b - h, x + 1, b - h - 9, x + 2, b - h, s2);
        p.px(x, b - h - 10, '#c9a24a');
      }
      p.rect(0, 78, 124, 2, '#6b9b58');
    },
  },
  'pakistan-monument': {
    name: 'Pakistan Monument', city: 'islamabad', w: 100, h: 52, quiz: true,
    fact: 'Four large petals for the four provinces and three smaller ones for the territories.',
    paint: (p) => {
      const c = '#c17f5f', l = '#dca07f', d = '#9b5f45';
      p.rect(6, 46, 88, 6, '#b9b2a6');
      p.poly([[10, 46], [18, 14], [34, 10], [40, 46]], c);
      p.poly([[18, 14], [34, 10], [26, 20]], l);
      p.poly([[60, 46], [66, 10], [82, 14], [90, 46]], c);
      p.poly([[66, 10], [82, 14], [74, 20]], l);
      p.poly([[30, 46], [40, 6], [56, 4], [62, 46]], l);
      p.poly([[40, 6], [56, 4], [50, 46], [40, 46]], c);
      p.poly([[22, 46], [28, 26], [34, 46]], d);
      p.poly([[66, 46], [72, 26], [78, 46]], d);
      p.line(40, 6, 40, 46, d);
    },
  },
  'shah-rukn-e-alam': {
    name: 'Tomb of Shah Rukn-e-Alam', city: 'multan', w: 80, h: 76, quiz: true,
    fact: 'A 14th-century octagonal brick tomb, banded with glazed blue Multani tilework.',
    paint: (p) => {
      const b = '#b8714a', bs = '#935637', blue = '#2c6fb0', w = '#f2ede2';
      p.rect(8, 44, 64, 32, b);
      p.rect(58, 44, 14, 32, bs);
      p.rect(8, 48, 64, 2, blue);
      p.rect(8, 60, 64, 1, w);
      archOpening(p, 30, 52, 20, 24, '#5a3424');
      archOpening(p, 34, 56, 12, 20, '#2c6fb0');
      for (const x of [6, 70]) { p.rect(x, 36, 5, 40, bs); p.dome(x + 2, 36, 3, w); }
      bricks(p, 8, 62, 64, 14, bs, 4);
      p.rect(18, 28, 44, 16, b);
      p.rect(18, 30, 44, 2, blue);
      p.rect(52, 28, 10, 16, bs);
      crenels(p, 18, 28, 44, w, 4);
      p.dome(40, 26, 17, w, '#ffffff');
      p.vl(40, 2, 8, '#c9a24a');
    },
  },
  'derawar-fort': {
    name: 'Derawar Fort', city: 'bahawalpur', w: 140, h: 60, quiz: true,
    fact: 'Forty bastions rise out of the Cholistan Desert, visible for miles across the sand.',
    paint: (p) => {
      const c = '#d6a56e', s = '#b58552', l = '#e8bd85';
      p.rect(0, 22, 140, 38, c);
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 26;
        p.rect(x, 12, 16, 48, l);
        p.rect(x + 11, 12, 5, 48, s);
        crenels(p, x, 12, 16, l, 3);
        for (let y = 20; y < 56; y += 9) p.px(x + 7, y, '#6b4a33');
      }
      crenels(p, 0, 22, 140, c, 4);
      p.dither(0, 54, 140, 6, c, s, 0.4);
      p.ridge(0, 140, 60, (x) => 3 + Math.sin(x / 11) * 2, '#e2bf86');
    },
  },
  'noor-mahal': {
    name: 'Noor Mahal', city: 'bahawalpur', w: 110, h: 58, quiz: true,
    fact: 'An 1872 palace of the Nawabs of Bahawalpur blending Italian and Islamic styles.',
    paint: (p) => {
      const c = '#f1e9d6', s = '#d3c7ad', d = '#e7d9b8';
      p.rect(6, 30, 98, 28, c);
      p.rect(86, 30, 18, 28, s);
      p.rect(4, 28, 102, 2, d);
      for (let x = 10; x < 100; x += 8) { p.rect(x, 34, 2, 20, s); archOpening(p, x + 3, 36, 4, 10, '#6c7b8e'); }
      p.rect(40, 18, 30, 12, c);
      p.dome(55, 18, 13, '#e9e2cf', '#ffffff');
      p.vl(55, 2, 5, '#c9a24a');
      for (const x of [12, 98]) { p.rect(x - 4, 22, 9, 8, c); p.dome(x, 22, 4, '#e9e2cf'); }
      p.rect(0, 56, 110, 2, '#7ba05c');
    },
  },
  'lansdowne-bridge': {
    name: 'Lansdowne Bridge', city: 'sukkur', w: 150, h: 54, quiz: true,
    fact: 'Opened in 1889, once the longest cantilever bridge in the world, spanning the Indus.',
    paint: (p) => {
      water(p, 0, 42, 150, 12, '#5f8fa6', 9);
      const st = '#4a4f5b', st2 = '#6a707d';
      for (const [bx, dir] of [[18, 1], [132, -1]] as const) {
        p.rect(bx - 4, 10, 8, 34, st);
        p.rect(bx - 6, 8, 12, 3, st2);
        for (let i = 0; i < 52; i++) {
          const x = bx + dir * (4 + i);
          const top = 10 + Math.round((i / 52) * 22);
          p.px(x, top, st);
          p.px(x, 34, st);
          if (i % 6 === 0) p.line(x, top, x + dir * 6, 34, st2);
        }
      }
      p.rect(0, 34, 150, 3, st);
      p.rect(0, 37, 150, 1, '#2f333b');
      p.rect(0, 40, 14, 4, '#b39e7a');
      p.rect(136, 40, 14, 4, '#b39e7a');
    },
  },
  'mohenjo-daro': {
    name: 'Mohenjo-daro', city: 'larkana', w: 116, h: 52, quiz: true,
    fact: 'A 4,500-year-old planned city of the Indus Valley Civilisation, with a Great Bath.',
    paint: (p) => {
      const b = '#c38a5c', s = '#9e6a43', l = '#d8a374';
      p.rect(20, 30, 76, 22, b);
      p.rect(30, 22, 56, 10, l);
      p.rect(40, 14, 36, 10, b);
      p.dome(58, 14, 10, s);
      bricks(p, 20, 30, 76, 22, s, 2);
      bricks(p, 30, 22, 56, 8, s, 3);
      for (let x = 0; x < 116; x += 14) { p.rect(x, 44, 10, 8, l); p.rect(x + 2, 46, 6, 6, s); }
      p.rect(0, 50, 116, 2, '#cfb48a');
    },
  },
  'ghanta-ghar': {
    name: 'Faisalabad Clock Tower', city: 'faisalabad', w: 50, h: 86, quiz: true,
    fact: 'Ghanta Ghar stands at the heart of eight bazaars laid out like the Union Jack.',
    paint: (p) => clockTower(p, '#c98b5a', '#a26d42', '#f2e8d4', '#8a5a3a'),
  },
  'gujranwala-clock': {
    name: 'Gujranwala Ghanta Ghar', city: 'gujranwala', w: 50, h: 86,
    fact: 'The clock tower watches over the city of pehlwans and good food.',
    paint: (p) => clockTower(p, '#e3d6bc', '#c2b394', '#ffffff', '#6f5f4a'),
  },
  'jacobabad-clock': {
    name: 'Jacobabad Clock Tower', city: 'jacobabad', w: 50, h: 86,
    fact: 'An old colonial clock tower in one of the hottest towns on Earth.',
    paint: (p) => clockTower(p, '#d9b98a', '#b79566', '#fff8e8', '#7d5b3e'),
  },
  'khyber-gate': {
    name: 'Bab-e-Khyber', city: 'peshawar', w: 96, h: 60, quiz: true,
    fact: 'The gate at Jamrud marks the start of the historic Khyber Pass road.',
    paint: (p) => {
      const c = '#b4a58c', s = '#91836c', l = '#cbbea6';
      p.rect(20, 22, 56, 38, c);
      crenels(p, 20, 22, 56, c, 4);
      archOpening(p, 36, 30, 24, 30, '#4d4136');
      for (const x of [8, 74]) {
        p.rect(x, 10, 14, 50, l);
        p.rect(x + 10, 10, 4, 50, s);
        crenels(p, x, 10, 14, l, 3);
        p.rect(x + 5, 18, 3, 6, '#4d4136');
      }
      p.rect(30, 26, 36, 3, '#2d5a3f');
      p.rect(0, 58, 96, 2, '#a28e6c');
    },
  },
  'islamia-college': {
    name: 'Islamia College', city: 'peshawar', w: 110, h: 66,
    fact: 'A 1913 red-brick campus whose domed clock tower appears on the old 1000-rupee note.',
    paint: (p) => {
      const b = '#b4583f', s = '#8e432f', w = '#f1ece2';
      p.rect(4, 36, 102, 30, b);
      p.rect(4, 36, 102, 2, w);
      for (let x = 8; x < 104; x += 8) archOpening(p, x, 44, 5, 14, '#4a2a24');
      p.rect(44, 14, 22, 52, b);
      p.rect(60, 14, 6, 52, s);
      p.circ(55, 26, 4, w);
      p.px(55, 25, '#333'); p.px(56, 26, '#333');
      p.onion(55, 14, 9, w, '#ffffff', '#c9a24a');
      for (const x of [10, 100]) p.onion(x, 36, 5, w, '#ffffff');
      p.rect(0, 64, 110, 2, '#6f9a52');
    },
  },
  'takht-i-bahi': {
    name: 'Takht-i-Bahi', city: 'mardan', w: 116, h: 56, quiz: true,
    fact: 'A 1st-century Buddhist monastery perched on a hilltop, a UNESCO World Heritage Site.',
    paint: (p) => {
      hill(p, 0, 116, 56, 30, '#8c8a6a', 11);
      const st = '#a89d86', s = '#867b66';
      p.rect(26, 18, 64, 14, st);
      for (let x = 28; x < 88; x += 7) { p.rect(x, 14, 5, 6, st); p.rect(x + 1, 16, 3, 3, s); }
      p.rect(48, 8, 18, 10, st);
      p.dome(57, 8, 6, s);
      p.dither(26, 28, 64, 4, st, s, 0.4);
    },
  },
  'rohtas-fort': {
    name: 'Rohtas Fort', city: 'jhelum', w: 110, h: 58, quiz: true,
    fact: 'Built by Sher Shah Suri in the 1540s; its walls run for over four kilometres.',
    paint: (p) => {
      const c = '#a8957a', s = '#86745c', l = '#bba98d';
      p.rect(0, 26, 110, 32, c);
      crenels(p, 0, 26, 110, c, 5);
      for (const x of [26, 70]) {
        p.rect(x, 12, 14, 46, l);
        p.rect(x + 10, 12, 4, 46, s);
        crenels(p, x, 12, 14, l, 3);
      }
      archOpening(p, 44, 22, 22, 36, '#3f362d');
      p.rect(42, 18, 26, 4, l);
      p.dither(0, 50, 110, 8, c, s, 0.3);
    },
  },
  'katas-raj': {
    name: 'Katas Raj Temples', city: 'chakwal', w: 110, h: 60, quiz: true,
    fact: 'Ancient Hindu temples around a sacred pond in the Salt Range.',
    paint: (p) => {
      hill(p, 0, 110, 46, 16, '#a79a7c', 13);
      const c = '#d6c6a4', s = '#b4a37f';
      for (const [x, h] of [[20, 30], [46, 40], [74, 26], [92, 20]] as const) {
        p.rect(x, 46 - h * 0.4, 14, h * 0.4, c);
        for (let i = 0; i < h * 0.6; i++) {
          const w = Math.round(7 - (i / (h * 0.6)) * 5);
          p.hl(x + 7 - w, x + 7 + w, 46 - h * 0.4 - i, i % 3 ? c : s);
        }
        p.px(x + 7, 46 - h - 1, '#c9a24a');
      }
      water(p, 6, 48, 98, 10, '#4f9b8c', 4);
      p.rect(0, 58, 110, 2, '#c7b694');
    },
  },
  'hiran-minar': {
    name: 'Hiran Minar', city: 'sheikhupura', w: 110, h: 60, quiz: true,
    fact: "Emperor Jahangir's 1606 minaret and water tank, built in memory of his pet antelope.",
    paint: (p) => {
      water(p, 0, 46, 110, 14, '#5c9aa6', 6);
      p.rect(46, 40, 18, 8, '#c49b6c');
      p.rect(48, 32, 14, 8, '#d7b083');
      p.dome(55, 32, 6, '#e8d4b0');
      p.rect(0, 46, 46, 2, '#b88c5d');
      const c = '#c9a274', s = '#a6825a';
      for (let y = 6; y < 46; y++) { const hw = Math.round(2 + (y - 6) / 12); p.hl(18 - hw, 18 + hw, y, c); p.px(18 + hw, y, s); }
      p.rect(14, 18, 9, 1, '#e8d4b0');
      p.rect(14, 30, 9, 1, '#e8d4b0');
      p.dome(18, 6, 3, '#e8d4b0');
    },
  },
  'umar-hayat-mahal': {
    name: 'Umar Hayat Mahal', city: 'chiniot', w: 70, h: 72, quiz: true,
    fact: 'A 1920s five-storey haveli famed for the woodwork of Chiniot craftsmen.',
    paint: (p) => {
      const c = '#c7a37a', s = '#a3805a', wd = '#6b4329';
      p.rect(10, 10, 50, 62, c);
      p.rect(50, 10, 10, 62, s);
      for (let fl = 0; fl < 5; fl++) {
        const y = 14 + fl * 12;
        p.rect(8, y + 8, 54, 2, wd);
        for (let x = 14; x < 56; x += 10) { p.rect(x, y, 6, 8, wd); p.rect(x + 1, y + 1, 4, 6, '#8c5a3a'); p.px(x + 3, y + 1, '#d9b98a'); }
      }
      p.rect(24, 4, 22, 6, c);
      p.dome(35, 4, 5, '#dcc39c');
      p.rect(28, 62, 14, 10, wd);
    },
  },
  'baba-farid': {
    name: 'Shrine of Baba Farid', city: 'pakpattan', w: 70, h: 60,
    fact: 'The resting place of the 13th-century Punjabi poet-saint Baba Farid Ganjshakar.',
    paint: (p) => shrine(p, '#f2efe7', '#4f9a6a', '#d4cec2'),
  },
  'bulleh-shah': {
    name: 'Shrine of Bulleh Shah', city: 'kasur', w: 70, h: 60,
    fact: "Bulleh Shah's verses are still sung here by qawwals every Thursday night.",
    paint: (p) => shrine(p, '#f6f1e6', '#3f8f6a', '#d8d1c3'),
  },
  'heer-ranjha': {
    name: 'Tomb of Heer Ranjha', city: 'jhang', w: 70, h: 60,
    fact: "Waris Shah's epic love story of Heer and Ranjha ends at this tomb in Jhang.",
    paint: (p) => shrine(p, '#efe4cf', '#c98b5a', '#d0c2a4'),
  },
  'bhong-mosque': {
    name: 'Bhong Mosque', city: 'sadiqabad', w: 110, h: 64, quiz: true,
    fact: 'An ornate village mosque that won the Aga Khan Award for Architecture in 1986.',
    paint: (p) => {
      const c = '#f0e6d2', s = '#d4c4a4', g = '#d9b25a', t = '#3f7fa8';
      p.rect(14, 34, 82, 30, c);
      p.rect(80, 34, 16, 30, s);
      p.rect(14, 38, 82, 2, t);
      for (let x = 18; x < 92; x += 8) archOpening(p, x, 44, 5, 14, '#7b4b3a');
      p.onion(55, 34, 13, g, '#f3d98b', g);
      p.onion(32, 34, 7, '#e8dcc2', '#ffffff');
      p.onion(78, 34, 7, '#e8dcc2', '#ffffff');
      minaret(p, 6, 64, 54, 5, c, t, g);
      minaret(p, 104, 64, 54, 5, c, t, g);
    },
  },
  'kohat-tunnel': {
    name: 'Kohat Tunnel', city: 'kohat', w: 116, h: 56,
    fact: 'A 1.9 km tunnel through the Kohat Pass, opened in 2003.',
    paint: (p) => {
      hill(p, 0, 116, 56, 44, '#8d8467', 21);
      p.rect(40, 30, 36, 26, '#c9c1ad');
      archOpening(p, 46, 34, 24, 22, '#1f1d24');
      p.rect(40, 28, 36, 3, '#a39b88');
      p.rect(0, 52, 116, 4, '#6c6a66');
      p.hl(0, 116, 54, '#e2d48a');
    },
  },
  'ilyasi-mosque': {
    name: 'Ilyasi Mosque', city: 'abbottabad', w: 90, h: 60,
    fact: 'A hillside mosque in Nawanshehr built over a cold mountain spring.',
    paint: (p) => {
      hill(p, 0, 90, 60, 18, '#4e7a4f', 31);
      const c = '#efeae0', s = '#cfc8ba';
      p.rect(24, 36, 42, 22, c);
      p.rect(56, 36, 10, 22, s);
      for (let x = 28; x < 62; x += 7) archOpening(p, x, 42, 4, 12, '#56606e');
      p.dome(45, 36, 10, '#5f9e7a', '#83bd98');
      minaret(p, 20, 58, 34, 3, c, '#5f9e7a', '#5f9e7a', 'dome');
      minaret(p, 70, 58, 34, 3, c, '#5f9e7a', '#5f9e7a', 'dome');
      pine(p, 8, 60, 22, '#2f5a43');
      pine(p, 84, 60, 26, '#2b5340');
      water(p, 30, 56, 30, 4, '#7fb7c8', 2);
    },
  },
  'pacco-qila': {
    name: 'Pacco Qila', city: 'hyderabad', w: 110, h: 50,
    fact: 'The "strong fort" of the Talpur Mirs, built of fired brick in 1768.',
    paint: (p) => {
      const c = '#b98a62', s = '#966c48';
      p.rect(0, 20, 110, 30, c);
      crenels(p, 0, 20, 110, c, 5);
      for (const x of [10, 50, 90]) { p.rect(x, 12, 12, 38, '#c99a70'); crenels(p, x, 12, 12, '#c99a70', 3); }
      archOpening(p, 50, 30, 12, 20, '#4b3326');
      bricks(p, 0, 22, 110, 28, s, 8);
      // windcatchers (manghs) of old Hyderabad behind
      for (const x of [28, 74]) { p.rect(x, 4, 8, 16, '#e6ddd0'); p.tri(x, 4, x + 8, 4, x + 8, 0, '#d2c7b6'); }
    },
  },
  'wah-gardens': {
    name: 'Wah Gardens', city: 'wah', w: 110, h: 50,
    fact: 'A Mughal garden of pools and cypresses where emperors rested on the road to Kashmir.',
    paint: (p) => {
      water(p, 6, 40, 98, 6, '#6aa8b6', 5);
      p.rect(0, 46, 110, 4, '#a08a6a');
      for (let x = 4; x < 110; x += 12) cypress(p, x, 40, 22, '#2f5a3e');
      const c = '#d8c09a';
      p.rect(40, 24, 30, 16, c);
      for (let x = 42; x < 68; x += 6) archOpening(p, x, 28, 4, 10, '#6a5040');
      p.dome(55, 24, 7, '#e8d8b8');
    },
  },
  'kahu-jo-daro': {
    name: 'Kahu-jo-daro Stupa', city: 'mirpurkhas', w: 70, h: 44,
    fact: 'The brick remains of a Buddhist stupa from around the 4th century CE.',
    paint: (p) => {
      const b = '#bb8458', s = '#966541';
      p.rect(8, 30, 54, 14, b);
      p.rect(16, 24, 38, 6, b);
      p.dome(35, 24, 15, b);
      bricks(p, 8, 14, 54, 30, s, 7);
      p.rect(0, 42, 70, 2, '#c8ad80');
    },
  },
  harappa: {
    name: 'Harappa', city: 'sahiwal', w: 110, h: 40,
    fact: 'The Bronze Age city that gave the Harappan civilisation its name.',
    paint: (p) => {
      const b = '#c08758', s = '#9b6540';
      hill(p, 0, 110, 40, 12, '#c6a77a', 41);
      for (let i = 0; i < 7; i++) { const x = 6 + i * 15; p.rect(x, 26, 11, 12, b); p.rect(x + 2, 29, 7, 9, s); }
      p.rect(0, 38, 110, 2, '#d3b98d');
    },
  },
  'pattan-minara': {
    name: 'Pattan Minara', city: 'rahimyarkhan', w: 50, h: 70,
    fact: 'A ruined brick tower in the desert, all that remains of an ancient settlement.',
    paint: (p) => {
      const b = '#b97d50', s = '#93603b';
      p.rect(14, 14, 22, 56, b);
      p.rect(30, 14, 6, 56, s);
      p.rect(12, 30, 26, 2, s);
      p.rect(12, 50, 26, 2, s);
      archOpening(p, 21, 54, 8, 16, '#4d3022');
      p.rect(14, 10, 4, 4, b); p.rect(22, 8, 5, 6, b); p.rect(31, 11, 5, 3, s);
      bricks(p, 14, 14, 22, 56, s, 5);
      p.ridge(0, 50, 70, (x) => 3 + Math.sin(x / 6), '#e2bf86');
    },
  },
  'fort-munro': {
    name: 'Fort Munro', city: 'dgkhan', w: 116, h: 56,
    fact: 'A cool hill station in the Sulaiman Mountains, 1,800 m above the plains.',
    paint: (p) => {
      hill(p, 0, 116, 56, 44, '#7f7a5e', 51);
      hill(p, 30, 116, 56, 30, '#6b6a50', 52);
      for (const [x, y] of [[40, 24], [56, 28], [70, 26]] as const) {
        p.rect(x, y, 10, 7, '#e4dccb');
        p.tri(x - 1, y, x + 5, y - 5, x + 11, y, '#8e3b35');
      }
      pine(p, 30, 30, 10, '#3f5d45');
      pine(p, 86, 34, 12, '#3a5640');
    },
  },
  'miri-qalat': {
    name: 'Miri Qalat', city: 'turbat', w: 100, h: 52,
    fact: 'An ancient mud fort on a mound in the Kech valley, inhabited for millennia.',
    paint: (p) => {
      hill(p, 0, 100, 52, 18, '#c9a57a', 61);
      const c = '#b88d62', s = '#94704b';
      p.rect(24, 18, 52, 18, c);
      crenels(p, 24, 18, 52, c, 5);
      for (const x of [20, 72]) { p.rect(x, 10, 10, 26, c); p.rect(x + 7, 10, 3, 26, s); }
      p.rect(44, 26, 10, 10, s);
    },
  },
  'moola-pass': {
    name: 'Moola Hills', city: 'khuzdar', w: 120, h: 60,
    fact: 'Rugged folded mountains and a turquoise river cut through the Moola valley.',
    paint: (p) => {
      p.poly([[0, 60], [18, 18], [34, 34], [52, 8], [72, 40], [90, 20], [120, 60]], '#9a7e62');
      p.poly([[18, 18], [26, 60], [0, 60]], '#7d6650');
      p.poly([[52, 8], [60, 60], [40, 60]], '#836a52');
      for (let y = 22; y < 60; y += 5) p.line(20 + (y % 7), y, 110 - (y % 9), y + 3, '#8b7058');
      water(p, 0, 54, 120, 6, '#4fb3b0', 3);
    },
  },
  'water-tower': {
    name: 'Junction Water Tower', city: 'khanewal', w: 46, h: 70,
    fact: 'Steam locomotives once drank from towers like this one at busy railway junctions.',
    paint: (p) => {
      const st = '#5b6b73', tk = '#7f8f96';
      for (const x of [10, 34]) p.rect(x, 30, 2, 40, st);
      p.line(12, 36, 34, 62, st);
      p.line(34, 36, 12, 62, st);
      p.rect(4, 10, 38, 20, tk);
      p.rect(4, 10, 38, 2, '#9aa9af');
      p.rect(34, 12, 8, 18, st);
      for (let x = 8; x < 40; x += 6) p.vl(x, 12, 29, '#6d7d85');
      p.vl(42, 26, 44, st);
      p.rect(42, 44, 4, 2, st);
    },
  },
  'iqbal-manzil': {
    name: 'Iqbal Manzil', city: 'sialkot', w: 80, h: 56,
    fact: 'The house where the poet-philosopher Allama Muhammad Iqbal was born in 1877.',
    paint: (p) => {
      const c = '#c99a72', s = '#a57a55', wd = '#5d3a25';
      p.rect(8, 12, 64, 44, c);
      p.rect(58, 12, 14, 44, s);
      p.rect(6, 10, 68, 3, '#e8dcc6');
      for (let x = 14; x < 66; x += 12) { p.rect(x, 18, 7, 10, wd); p.rect(x, 34, 7, 10, wd); p.rect(x - 1, 28, 9, 2, wd); }
      p.rect(32, 44, 14, 12, wd);
      p.rect(30, 30, 18, 3, '#e8dcc6');
    },
  },
  barrage: {
    name: 'Rasul Barrage', city: 'mandibahauddin', w: 150, h: 40,
    fact: 'A barrage on the River Jhelum feeding canals across the Punjab plains.',
    paint: (p) => barragePaint(p),
  },
  panjnad: {
    name: 'Panjnad Headworks', city: 'muzaffargarh', w: 150, h: 40,
    fact: "Where the Punjab's five rivers meet before joining the Indus.",
    paint: (p) => barragePaint(p, '#9a8d78'),
  },
  kilns: {
    name: 'Pottery Kilns', city: 'gujrat', w: 80, h: 60,
    fact: "Gujrat's potters fire clay in kilns that smoke across the countryside.",
    paint: (p) => {
      p.rect(0, 46, 80, 14, '#b2704c');
      bricks(p, 0, 46, 80, 14, '#8e553a', 3);
      p.rect(30, 6, 10, 40, '#a7623f');
      p.rect(28, 4, 14, 3, '#7c4630');
      p.rect(38, 6, 2, 40, '#874e33');
      for (const x of [6, 54]) { p.dome(x + 9, 46, 9, '#c47e54'); }
      for (const x of [10, 62]) { p.rect(x, 52, 4, 6, '#3d2b23'); }
      for (let i = 0; i < 4; i++) { p.rect(54 + i * 6, 40, 4, 6, '#c96f48'); p.rect(55 + i * 6, 39, 2, 1, '#c96f48'); }
    },
  },
  silos: {
    name: 'Rice Mills', city: 'kamoke', w: 90, h: 56,
    fact: 'The basmati belt between Gujranwala and Sheikhupura feeds rice mills like these.',
    paint: (p) => {
      const c = '#c7c6bd', s = '#a5a49b';
      for (const x of [10, 26, 42]) { p.rect(x, 14, 14, 42, c); p.rect(x + 10, 14, 4, 42, s); p.dome(x + 7, 14, 7, '#dcdbd2'); }
      p.rect(58, 28, 30, 28, '#b8735a');
      p.tri(56, 28, 73, 18, 90, 28, '#7e4a3a');
      p.rect(68, 40, 10, 16, '#5d3a2c');
      p.rect(8, 20, 50, 2, '#7f8079');
    },
  },
  stadium: {
    name: 'Gojra Hockey Ground', city: 'gojra', w: 110, h: 60,
    fact: 'Gojra is called the nursery of Pakistani hockey; Olympians grew up on its fields.',
    paint: (p) => {
      p.rect(0, 50, 110, 10, '#4f9a5a');
      p.hl(0, 110, 54, '#f0f0e8');
      p.rect(10, 36, 90, 14, '#c3b9a6');
      for (let y = 38; y < 50; y += 3) p.hl(12, 98, y, '#a39a88');
      for (const x of [6, 104]) { p.vl(x, 4, 50, '#6d757c'); p.rect(x - 4, 2, 9, 5, '#dfe4e6'); for (let i = 0; i < 3; i++) p.px(x - 3 + i * 3, 4, '#fff4c0'); }
      p.rect(40, 30, 30, 6, '#2f7a52');
    },
  },
  'old-bazaar': {
    name: 'Raja Bazaar', city: 'rawalpindi', w: 120, h: 60,
    fact: 'One of the oldest and busiest bazaars of Rawalpindi, a maze of balconies and signs.',
    paint: (p) => {
      const r = rng(77);
      let x = 0;
      while (x < 120) {
        const w = r.int(14, 22), h = r.int(30, 52);
        const c = r.pick(['#c9a27a', '#d9c29a', '#b9876a', '#cdb79a', '#a9b3a0']);
        p.rect(x, 60 - h, w, h, c);
        p.rect(x, 60 - h, w, 2, shade(c, -0.2));
        for (let y = 60 - h + 6; y < 48; y += 11) {
          p.rect(x + 2, y + 6, w - 4, 2, '#5d3a25');
          for (let k = x + 3; k < x + w - 4; k += 5) p.rect(k, y, 3, 5, '#46505e');
        }
        p.rect(x + 2, 46, w - 4, 4, r.pick(['#c93f3f', '#2f7a66', '#d9a43a', '#3f6fa8']));
        p.rect(x + 2, 50, w - 4, 10, '#3a2f2a');
        x += w;
      }
      for (let i = 0; i < 120; i += 2) p.px(i, 22 + Math.round(Math.sin(i / 9) * 2), '#3a3a3a');
    },
  },
  'hanna-lake': {
    name: 'Hanna Lake', city: 'quetta', w: 130, h: 56,
    fact: 'A turquoise lake cradled by bare brown mountains just outside Quetta.',
    paint: (p) => {
      p.poly([[0, 44], [20, 10], [40, 26], [62, 4], [86, 28], [104, 14], [130, 44]], '#9c8366');
      p.poly([[62, 4], [70, 44], [50, 44]], '#86705a');
      p.poly([[20, 10], [28, 44], [8, 44]], '#86705a');
      for (let y = 14; y < 44; y += 6) p.line(10 + (y % 5), y, 120, y + 2, '#a88f72');
      water(p, 0, 42, 130, 14, '#4fb6c2', 12);
      p.rect(0, 42, 130, 1, '#8fd6dc');
    },
  },
  'indus-bridge': {
    name: 'Indus Bridge', city: 'dikhan', w: 150, h: 44,
    fact: 'The wide, braided Indus at Dera Ismail Khan, crossed by a long road bridge.',
    paint: (p) => {
      water(p, 0, 30, 150, 14, '#6f9fb0', 14);
      p.rect(0, 22, 150, 3, '#8f8a80');
      for (let x = 6; x < 150; x += 18) p.rect(x, 25, 4, 10, '#7b766d');
      p.hl(0, 150, 21, '#b8b2a6');
      p.ridge(0, 150, 44, (x) => 2 + Math.sin(x / 13) * 1.5, '#d8c69a');
    },
  },
  'fort-abbas': {
    name: 'Fort Abbas', city: 'bahawalnagar', w: 90, h: 46,
    fact: 'A desert fort at the edge of the Cholistan, near the dry bed of the Hakra.',
    paint: (p) => {
      const c = '#d4a874', s = '#b28555';
      p.rect(10, 18, 70, 28, c);
      crenels(p, 10, 18, 70, c, 4);
      for (const x of [4, 76]) { p.rect(x, 10, 12, 36, '#e2b985'); p.rect(x + 8, 10, 4, 36, s); crenels(p, x, 10, 12, '#e2b985', 3); }
      archOpening(p, 39, 28, 12, 18, '#5a3d27');
      p.ridge(0, 90, 46, (x) => 3 + Math.sin(x / 7) * 2, '#e8c690');
    },
  },
  farmstead: {
    name: 'Village Farmstead', city: 'okara', w: 100, h: 44,
    fact: 'Mud-plastered homes, a tube well and haystacks: the rhythm of rural Punjab.',
    paint: (p) => {
      p.rect(0, 36, 100, 8, '#7ea64f');
      for (let x = 0; x < 100; x += 4) p.vl(x, 37, 43, '#93b85d');
      p.rect(10, 20, 30, 16, '#c9a275');
      p.rect(8, 18, 34, 3, '#a47e55');
      p.rect(20, 26, 8, 10, '#5d3a25');
      p.dome(62, 36, 9, '#d8c07a');
      p.vl(62, 24, 28, '#8a6a3a');
      p.rect(78, 26, 10, 10, '#9aa3a8');
      p.rect(80, 30, 6, 2, '#6fa8c8');
      p.vl(90, 10, 36, '#6b5a4a');
      p.line(90, 10, 70, 14, '#3b3b3b');
    },
  },
  'cotton-fields': {
    name: 'Cotton Fields', city: 'vehari', w: 110, h: 40,
    fact: 'Southern Punjab and Sindh grow much of the cotton that clothes the country.',
    paint: (p) => {
      p.rect(0, 22, 110, 18, '#6f8f4a');
      const r = rng(9);
      for (let y = 24; y < 40; y += 3) for (let x = (y % 2) * 2; x < 110; x += 4) { p.px(x, y, '#56743a'); if (r.chance(0.5)) p.px(x + 1, y - 1, '#f6f3ea'); }
      for (const x of [20, 70]) { p.dome(x, 22, 7, '#f1ede2'); p.rect(x - 7, 22, 15, 2, '#d9d3c4'); }
    },
  },
  windcatchers: {
    name: 'Sindhi Windcatchers', city: 'tandoadam', w: 100, h: 50,
    fact: 'Rooftop "manghs" once caught the cool sea breeze for homes across lower Sindh.',
    paint: (p) => {
      const r = rng(5);
      for (let i = 0; i < 5; i++) {
        const x = i * 20, h = r.int(18, 28);
        p.rect(x, 50 - h, 20, h, r.pick(['#ece4d6', '#e2d6c2', '#f2ece0']));
        p.rect(x + 6, 50 - h - 12, 8, 12, '#d8ccb8');
        p.tri(x + 6, 50 - h - 12, x + 14, 50 - h - 12, x + 14, 50 - h - 17, '#c2b49c');
        p.rect(x + 3, 50 - h + 6, 4, 6, '#2f5f9a');
        p.rect(x + 12, 50 - h + 6, 4, 6, '#2f5f9a');
      }
    },
  },
  orchard: {
    name: 'Kinnow Orchards', city: 'sargodha', w: 110, h: 40,
    fact: "Sargodha's kinnow mandarins are exported around the world each winter.",
    paint: (p) => {
      p.rect(0, 34, 110, 6, '#7a9a4a');
      for (let x = 6; x < 110; x += 14) {
        p.vl(x, 28, 34, '#5a3e2a');
        p.circ(x, 22, 7, '#3f7a3a');
        p.circ(x - 2, 20, 4, '#4f8f44');
        for (const [dx, dy] of [[-3, 22], [2, 18], [4, 24], [-1, 26]]) p.px(x + dx, dy, '#f2a031');
      }
    },
  },
};

function clockTower(p: P, c: Color, s: Color, face: Color, roof: Color) {
  p.rect(14, 30, 22, 56, c);
  p.rect(30, 30, 6, 56, s);
  p.rect(10, 80, 30, 6, s);
  archOpening(p, 19, 64, 12, 22, '#4a3326');
  p.rect(12, 28, 26, 3, shade(c, 0.15));
  p.rect(16, 12, 18, 16, c);
  p.rect(30, 12, 4, 16, s);
  p.circ(25, 20, 5, face);
  p.px(25, 17, '#333'); p.px(25, 18, '#333'); p.px(26, 20, '#333'); p.px(27, 20, '#333');
  p.rect(14, 10, 22, 2, shade(c, 0.15));
  p.dome(25, 10, 8, roof);
  p.vl(25, 0, 2, '#c9a24a');
  for (const x of [14, 36]) p.dome(x, 30, 3, roof);
}
function shrine(p: P, c: Color, dome: Color, s: Color) {
  p.rect(10, 30, 50, 30, c);
  p.rect(48, 30, 12, 30, s);
  p.rect(8, 28, 54, 3, shade(c, 0.1));
  archOpening(p, 28, 38, 14, 22, '#6a4a3a');
  for (const x of [14, 50]) archOpening(p, x, 40, 6, 12, '#7d6a5a');
  p.dome(35, 28, 15, dome, shade(dome, 0.25));
  p.vl(35, 4, 12, '#c9a24a');
  p.px(34, 6, '#c9a24a'); p.px(36, 6, '#c9a24a');
  for (const x of [10, 60]) { p.rect(x - 2, 18, 4, 12, c); p.dome(x, 18, 3, dome); }
  p.rect(58, 6, 1, 22, '#7a6a5a');
  p.rect(59, 6, 8, 5, '#3f8f5a');
  p.rect(0, 58, 70, 2, '#c7b89a');
}
function barragePaint(p: P, c: Color = '#a59a86') {
  water(p, 0, 26, 150, 14, '#6798aa', 3);
  p.rect(0, 14, 150, 5, c);
  for (let x = 2; x < 150; x += 10) {
    p.rect(x, 19, 3, 12, shade(c, -0.15));
    p.rect(x + 3, 21, 7, 6, '#4b5a63');
    p.rect(x + 3, 27, 7, 3, '#cfe3ea');
  }
  for (let x = 0; x < 150; x += 20) p.rect(x, 8, 6, 6, shade(c, 0.1));
  p.hl(0, 150, 13, '#7d7468');
}

/** Rendered (cached) landmark canvas. */
export function landmarkCanvas(id: string): HTMLCanvasElement {
  const def = LANDMARKS[id];
  if (!def) throw new Error('unknown landmark ' + id);
  return cached('lm:' + id, () => {
    const p = new P(def.w, def.h);
    def.paint(p);
    return p;
  });
}

/** A copy of the landmark tinted toward a haze colour (atmospheric depth). */
export function hazedLandmark(id: string, haze: Color, amt: number): HTMLCanvasElement {
  return cached(`lmh:${id}:${haze}:${amt.toFixed(2)}`, () => {
    const src = landmarkCanvas(id);
    const p = new P(src.width, src.height);
    p.blit(src, 0, 0);
    if (amt > 0) {
      p.ctx.globalAlpha = amt;
      p.ctx.globalCompositeOperation = 'source-atop';
      p.rect(0, 0, p.w, p.h, haze);
      p.ctx.globalAlpha = 1;
      p.ctx.globalCompositeOperation = 'source-over';
    }
    return p;
  });
}

export const QUIZ_LANDMARKS = Object.entries(LANDMARKS).filter(([, d]) => d.quiz).map(([id]) => id);
export { mix };
