import { P, Color, mix, shade, rng, periodicNoise, hashStr, cached } from './pixel';
import type { FarKind, HouseKind, TreeKind } from '../data/types';

// ---------------------------------------------------------------------------
// Reusable scenery painters: distant silhouettes, trees, houses, clouds.
// Height functions use periodic noise so travel layers tile seamlessly.
// ---------------------------------------------------------------------------

export function canopy(p: P, cx: number, cy: number, rx: number, ry: number, base: Color, light: Color, dark: Color, seed: number) {
  const r = rng(seed);
  const blobs = Math.max(3, Math.round((rx + ry) / 3));
  const pts: [number, number, number][] = [];
  for (let i = 0; i < blobs; i++) {
    const a = r.next() * Math.PI * 2, d = r.next() * 0.6;
    pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.max(2, Math.round(Math.min(rx, ry) * r.range(0.45, 0.7)))]);
  }
  for (const [x, y, rr] of pts) p.circ(Math.round(x + 1), Math.round(y + 2), rr, dark);
  for (const [x, y, rr] of pts) p.circ(Math.round(x), Math.round(y), rr, base);
  for (const [x, y, rr] of pts) if (y < cy + 1) p.circ(Math.round(x - rr * 0.35), Math.round(y - rr * 0.4), Math.max(1, Math.round(rr * 0.45)), light);
  for (let i = 0; i < rx * ry * 0.25; i++) {
    const x = Math.round(cx + r.range(-rx, rx)), y = Math.round(cy + r.range(-ry, ry));
    p.px(x, y, r.chance(0.5) ? light : dark);
  }
}

interface TreeColors { leaf: Color; light: Color; dark: Color; trunk: Color; bloom?: Color }
const TREE_COL: Record<TreeKind, TreeColors> = {
  palm: { leaf: '#3f8a4c', light: '#62a85a', dark: '#2b6440', trunk: '#8a6a48' },
  'date-palm': { leaf: '#4b8a4a', light: '#6aa65a', dark: '#2f6238', trunk: '#7d5c3e', bloom: '#d9822b' },
  neem: { leaf: '#4f8f45', light: '#71ad5a', dark: '#336a35', trunk: '#5b4232' },
  banyan: { leaf: '#3d7a3e', light: '#5c9a4e', dark: '#2a5a30', trunk: '#6b5442' },
  pine: { leaf: '#2f5e48', light: '#3f7a5a', dark: '#224636', trunk: '#4a3423' },
  poplar: { leaf: '#6a9a48', light: '#8ab85e', dark: '#4c7838', trunk: '#8a7a68' },
  kikar: { leaf: '#6f8a44', light: '#8fa65a', dark: '#4f6a34', trunk: '#4e3a2a' },
  bougainvillea: { leaf: '#3f7a40', light: '#f3a3c8', dark: '#c4508e', trunk: '#5b4232', bloom: '#e872ad' },
  jacaranda: { leaf: '#8c74c8', light: '#b19ae0', dark: '#6a56a0', trunk: '#5b4232', bloom: '#a58ad8' },
  orange: { leaf: '#3c7a38', light: '#58984a', dark: '#2a5a2c', trunk: '#5a3e2a', bloom: '#f2a031' },
  mango: { leaf: '#2f6a36', light: '#4a8a46', dark: '#204c28', trunk: '#4e3828' },
  chinar: { leaf: '#d0763a', light: '#e8a050', dark: '#a4502c', trunk: '#6a5a4c' },
  sheesham: { leaf: '#5e9a4e', light: '#82b866', dark: '#3f7438', trunk: '#5e4636' },
  amaltas: { leaf: '#5f9a42', light: '#f4d24a', dark: '#d4a52a', trunk: '#5b4232', bloom: '#f6d84e' },
  shrub: { leaf: '#5a8a44', light: '#78a656', dark: '#3e6a34', trunk: '#4e3a2a' },
  cypress: { leaf: '#2f5a3e', light: '#3f7450', dark: '#22432e', trunk: '#4a3423' },
};

/** Draw a tree with its base at (x, baseY); `size` ~ height in pixels. */
export function drawTree(p: P, kind: TreeKind, x: number, baseY: number, size: number, seed: number, tint?: (c: Color) => Color) {
  const t = tint ?? ((c: Color) => c);
  const C = TREE_COL[kind];
  const leaf = t(C.leaf), light = t(C.light), dark = t(C.dark), trunk = t(C.trunk);
  const r = rng(seed);
  switch (kind) {
    case 'palm': {
      const h = size, lean = r.range(-0.25, 0.25);
      let tx = x, ty = baseY;
      for (let i = 0; i < h; i++) {
        tx = x + Math.round(Math.sin((i / h) * 1.2) * lean * h * 0.6);
        ty = baseY - i;
        p.rect(tx, ty, 2, 1, i % 3 === 0 ? shade(trunk, -0.15) : trunk);
      }
      for (let f = 0; f < 7; f++) {
        const a = -Math.PI + (f / 6) * Math.PI;
        const len = size * 0.42;
        for (let k = 0; k < len; k++) {
          const fx = tx + 1 + Math.cos(a) * k;
          const fy = ty + Math.sin(a) * k * 0.45 + (k * k) / (len * 2.2);
          p.px(Math.round(fx), Math.round(fy), k < len * 0.5 ? leaf : dark);
          if (k % 2) p.px(Math.round(fx), Math.round(fy) + 1, dark);
        }
      }
      p.circ(tx + 1, ty, 1, light);
      break;
    }
    case 'date-palm': {
      const h = size;
      for (let i = 0; i < h; i++) p.rect(x, baseY - i, 3, 1, i % 2 ? trunk : shade(trunk, -0.2));
      const ty = baseY - h;
      for (let f = 0; f < 9; f++) {
        const a = -Math.PI * 1.05 + (f / 8) * Math.PI * 1.1;
        const len = size * 0.38;
        for (let k = 0; k < len; k++) {
          const fx = x + 1 + Math.cos(a) * k, fy = ty + Math.sin(a) * k * 0.6 + (k * k) / (len * 1.6);
          p.px(Math.round(fx), Math.round(fy), f % 2 ? leaf : light);
          p.px(Math.round(fx), Math.round(fy) + 1, dark);
        }
      }
      if (C.bloom) { p.rect(x - 1, ty + 2, 2, 3, t(C.bloom)); p.rect(x + 3, ty + 2, 2, 3, t(C.bloom)); }
      break;
    }
    case 'pine': {
      p.vl(x, baseY - 3, baseY, trunk);
      for (let i = 0; i < size; i++) {
        const w = Math.round(((size - i) / size) * size * 0.32) + (i % 4 === 0 ? 1 : 0);
        p.hl(x - w, x + w, baseY - 3 - i, i % 4 === 1 ? light : i % 4 === 3 ? dark : leaf);
      }
      break;
    }
    case 'cypress': {
      for (let i = 0; i < size; i++) {
        const tt = i / size;
        const w = Math.round(Math.sin(Math.min(1, (1 - tt) * 1.3) * Math.PI * 0.5) * (size * 0.12 + 1));
        p.hl(x - w, x + w, baseY - i, i % 3 ? leaf : light);
        p.px(x + w, baseY - i, dark);
      }
      break;
    }
    case 'poplar': {
      p.vl(x, baseY - size * 0.2, baseY, trunk);
      for (let i = 0; i < size * 0.85; i++) {
        const tt = i / (size * 0.85);
        const w = Math.max(1, Math.round(Math.sin(tt * Math.PI) * size * 0.11));
        p.hl(x - w, x + w, baseY - size * 0.15 - i, (i + seed) % 3 ? leaf : light);
        p.px(x + w, baseY - size * 0.15 - i, dark);
      }
      break;
    }
    case 'kikar': {
      p.line(x, baseY, x + 2, baseY - size * 0.6, trunk);
      p.line(x + 2, baseY - size * 0.6, x - size * 0.25, baseY - size * 0.8, trunk);
      p.line(x + 2, baseY - size * 0.6, x + size * 0.3, baseY - size * 0.82, trunk);
      p.ellipse(x + 1, Math.round(baseY - size * 0.86), Math.round(size * 0.5), Math.max(2, Math.round(size * 0.12)), leaf);
      p.hl(x - size * 0.4, x + size * 0.4, baseY - size * 0.95, light);
      p.hl(x - size * 0.45, x + size * 0.45, baseY - size * 0.76, dark);
      break;
    }
    case 'shrub': {
      canopy(p, x, baseY - size * 0.35, size * 0.55, size * 0.35, leaf, light, dark, seed);
      break;
    }
    default: {
      // broadleaf family
      const trunkH = Math.round(size * (kind === 'banyan' ? 0.45 : 0.4));
      p.rect(x - 1, baseY - trunkH, kind === 'banyan' ? 4 : 2, trunkH + 1, trunk);
      p.line(x, baseY - trunkH + 2, x - 4, baseY - trunkH - 3, trunk);
      p.line(x + 1, baseY - trunkH + 1, x + 5, baseY - trunkH - 4, trunk);
      const rx = size * (kind === 'banyan' ? 0.75 : kind === 'orange' ? 0.36 : 0.48);
      const ry = size * (kind === 'orange' ? 0.3 : 0.36);
      const cy = baseY - trunkH - ry * 0.6;
      canopy(p, x, cy, rx, ry, leaf, light, dark, seed);
      if (kind === 'banyan') for (let i = -3; i <= 3; i++) p.vl(Math.round(x + i * rx * 0.25), Math.round(cy + ry * 0.6), baseY - r.int(0, 4), shade(trunk, 0.15));
      if (C.bloom) {
        const bl = t(C.bloom);
        for (let i = 0; i < rx * ry * 0.18; i++) {
          const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next());
          p.px(Math.round(x + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), bl);
          if (kind === 'amaltas' && r.chance(0.4)) p.vl(Math.round(x + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), Math.round(cy + Math.sin(a) * ry * d) + 2, bl);
        }
      }
    }
  }
}

// ---------- distant silhouettes ----------
export interface FarOpts { sky: Color; far: Color; seed: number; snow?: boolean }

export function drawFar(p: P, kind: FarKind, baseY: number, o: FarOpts) {
  const W = p.w;
  const n1 = periodicNoise(o.seed, W, 4), n2 = periodicNoise(o.seed + 7, W, 5);
  const far = o.far, near = mix(o.far, '#2a2238', 0.18), haze = mix(o.far, o.sky, 0.45);
  switch (kind) {
    case 'snowpeaks':
    case 'mountains': {
      p.ridge(0, W, baseY, (x) => 52 + n1(x) * 26 + Math.abs(n2(x * 1.7)) * 10, haze);
      if (kind === 'snowpeaks' || o.snow) {
        for (let x = 0; x < W; x++) {
          const h = Math.round(52 + n1(x) * 26 + Math.abs(n2(x * 1.7)) * 10);
          if (h > 58) p.vl(x, baseY - h, baseY - h + Math.round((h - 58) * 0.6) + 1, mix('#ffffff', o.sky, 0.25));
        }
      }
      p.ridge(0, W, baseY, (x) => 26 + n2(x) * 14, far);
      break;
    }
    case 'hills':
    case 'margalla': {
      const green = kind === 'margalla' ? mix('#4f7a52', o.far, 0.45) : mix('#6d8a5a', o.far, 0.55);
      p.ridge(0, W, baseY, (x) => 30 + n1(x) * 12, mix(green, o.sky, 0.35));
      p.ridge(0, W, baseY, (x) => 16 + n2(x) * 8, green);
      if (kind === 'margalla') {
        const r = rng(o.seed);
        for (let i = 0; i < W / 3; i++) { const x = r.int(0, W - 1); const h = Math.round(16 + n2(x) * 8); p.px(x, baseY - h + r.int(1, 6), shade(green, -0.15)); }
      }
      break;
    }
    case 'rocky':
    case 'salt-range': {
      const rock = kind === 'salt-range' ? mix('#b89a84', o.far, 0.35) : mix('#a08566', o.far, 0.35);
      p.ridge(0, W, baseY, (x) => 44 + n1(x) * 20 + (Math.floor(x / 7) % 2) * 2, mix(rock, o.sky, 0.35));
      p.ridge(0, W, baseY, (x) => 22 + n2(x) * 12, rock);
      for (let x = 0; x < W; x += 3) {
        const h = Math.round(22 + n2(x) * 12);
        p.vl(x, baseY - h + 2, baseY - h + 5, shade(rock, -0.12));
      }
      if (kind === 'salt-range') for (let x = 0; x < W; x += 2) { const h = Math.round(22 + n2(x) * 12); if (x % 9 < 4) p.px(x, baseY - h + 7, '#e8d0c8'); }
      break;
    }
    case 'dunes': {
      const sand = mix('#e6c08a', o.far, 0.3);
      p.ridge(0, W, baseY, (x) => 18 + n1(x) * 8, mix(sand, o.sky, 0.3));
      p.ridge(0, W, baseY, (x) => 10 + n2(x) * 6, sand, shade(sand, 0.15));
      break;
    }
    case 'plains': {
      p.ridge(0, W, baseY, (x) => 5 + n1(x) * 2, mix('#6f8a52', o.sky, 0.5));
      const r = rng(o.seed + 3);
      for (let i = 0; i < W / 18; i++) drawTree(p, r.pick(['neem', 'sheesham', 'kikar'] as TreeKind[]), r.int(0, W), baseY - 3, r.int(8, 12), o.seed + i, (c) => mix(c, o.sky, 0.45));
      break;
    }
    case 'sea': {
      p.rect(0, baseY - 16, W, 16, mix('#4f8fb0', o.sky, 0.3));
      p.hl(0, W, baseY - 16, mix('#ffffff', o.sky, 0.4));
      const r = rng(o.seed);
      for (let i = 0; i < W / 4; i++) { const x = r.int(0, W - 4); p.hl(x, x + r.int(2, 5), baseY - r.int(1, 15), mix('#a8d4e6', o.sky, 0.3)); }
      for (let i = 0; i < 3; i++) {
        const x = r.int(10, W - 30), y = baseY - 18;
        p.rect(x, y, 18, 3, mix('#4b4f5c', o.sky, 0.4));
        p.rect(x + 10, y - 4, 5, 4, mix('#e8e4dc', o.sky, 0.4));
      }
      break;
    }
    case 'skyline':
    case 'chimneys': {
      const r = rng(o.seed + 11);
      let x = 0;
      const c = mix(o.far, '#3a3a52', 0.25);
      while (x < W) {
        const w = r.int(8, 20), h = kind === 'chimneys' ? r.int(8, 20) : r.int(14, 46);
        p.rect(x, baseY - h, w, h, mix(c, o.sky, r.range(0.2, 0.5)));
        if (kind === 'skyline' && r.chance(0.35)) { p.vl(x + Math.floor(w / 2), baseY - h - r.int(4, 10), baseY - h, c); }
        for (let wy = baseY - h + 3; wy < baseY - 2; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (r.chance(0.3)) p.px(wx, wy, mix('#ffe9a8', o.sky, 0.4));
        x += w + r.int(0, 3);
      }
      if (kind === 'chimneys') for (let i = 0; i < W / 70; i++) {
        const cx = r.int(0, W - 4);
        p.rect(cx, baseY - 44, 3, 44, mix('#7a5a4a', o.sky, 0.35));
        p.rect(cx - 1, baseY - 45, 5, 2, mix('#5a4038', o.sky, 0.35));
      } else for (let i = 0; i < W / 120; i++) {
        // port cranes
        const cx = r.int(10, W - 30);
        const cc = mix('#c44a3a', o.sky, 0.35);
        p.rect(cx, baseY - 36, 2, 36, cc);
        p.rect(cx - 10, baseY - 36, 28, 2, cc);
        p.vl(cx + 14, baseY - 34, baseY - 24, cc);
      }
      break;
    }
    case 'river': {
      p.rect(0, baseY - 6, W, 6, mix('#7fb0c0', o.sky, 0.35));
      for (let x = 0; x < W; x += 5) p.hl(x, x + 2, baseY - 3 + ((x / 5) % 2), mix('#cfe8ee', o.sky, 0.3));
      p.ridge(0, W, baseY - 6, (x) => 3 + n1(x) * 2, mix('#7d9a62', o.sky, 0.45));
      break;
    }
  }
}

// ---------- houses ----------
export function drawHouses(p: P, kind: HouseKind, x0: number, x1: number, baseY: number, seed: number, tint?: (c: Color) => Color, emissiveLit = false) {
  const t = tint ?? ((c: Color) => c);
  const r = rng(seed);
  let x = x0;
  const pal: Record<HouseKind, string[]> = {
    sindhi: ['#efe7da', '#e6dccb', '#f4efe6', '#dcd0bc'],
    punjab: ['#d9c3a3', '#c9a986', '#e0cfb4', '#b98f6e', '#d6bfa0', '#cbb7d0'],
    frontier: ['#b48e6a', '#a27c5a', '#c09c78'],
    hill: ['#e4dccb', '#d6ccb8', '#cfc4ae'],
    baloch: ['#c2a886', '#b39a78', '#cdb492'],
    modern: ['#dfe3e4', '#cdd3d6', '#e9ecec', '#c4cfd0'],
    'old-city': ['#d4a77a', '#c98f6a', '#e1c49e', '#b7836a', '#d9b98e'],
    colonial: ['#e9d8b0', '#e0caa0', '#f0e2c2'],
  };
  while (x < x1) {
    const w = r.int(14, 26);
    const h = kind === 'modern' ? r.int(18, 34) : kind === 'old-city' ? r.int(18, 30) : r.int(11, 20);
    const c = t(r.pick(pal[kind]));
    const s = shade(c, -0.14);
    const top = baseY - h;
    p.rect(x, top, w, h, c);
    p.rect(x + w - 2, top, 2, h, s);
    // roofs
    if (kind === 'hill' || kind === 'colonial') {
      const rc = t(kind === 'hill' ? r.pick(['#3f6b55', '#8e3b35', '#4b5f8a']) : '#9a5a44');
      p.poly([[x - 2, top], [x + w / 2, top - 7], [x + w + 2, top]], rc);
      p.hl(x - 2, x + w + 2, top, shade(rc, -0.2));
    } else {
      p.rect(x - 1, top - 1, w + 2, 2, shade(c, 0.12));
      if (kind === 'punjab' || kind === 'old-city' || kind === 'frontier') {
        for (let k = x; k < x + w; k += 3) p.px(k, top - 2, shade(c, 0.12)); // parapet jali
        if (r.chance(0.45)) { const tx = x + r.int(2, w - 6); p.rect(tx, top - 6, 5, 5, t('#2c2c34')); p.rect(tx, top - 6, 5, 1, t('#4a4a56')); } // black water tank
        if (r.chance(0.25)) { const dx = x + r.int(2, w - 4); p.circ(dx, top - 4, 2, t('#c9c9c9')); }
      }
      if (kind === 'sindhi' && r.chance(0.6)) { const mx = x + r.int(2, w - 8); p.rect(mx, top - 8, 6, 8, t('#d8ccb8')); p.tri(mx, top - 8, mx + 6, top - 8, mx + 6, top - 12, t('#c2b49c')); }
    }
    // windows & doors
    const winC = t(kind === 'sindhi' ? '#2f5f9a' : kind === 'modern' ? '#6f9fbf' : '#4a4658');
    for (let wy = top + 3; wy < baseY - 6; wy += 7)
      for (let wx = x + 3; wx < x + w - 5; wx += 6) {
        p.rect(wx, wy, 3, 4, winC);
        if (emissiveLit && r.chance(0.45)) {
          const X = wx, Y = wy;
          p.emissive.push((pp) => { pp.rect(X, Y, 3, 4, '#ffd98a'); pp.px(X, Y, '#fff2c4'); });
        }
        if (kind === 'old-city' && wy > top + 4) p.rect(wx - 1, wy + 4, 5, 1, t('#5d3a25'));
      }
    if (kind !== 'modern') p.rect(x + Math.floor(w / 2) - 2, baseY - 7, 4, 7, t(kind === 'sindhi' ? '#2f5f9a' : '#5a3a28'));
    x += w + r.int(0, 2);
  }
}

// ---------- clouds & birds ----------
export function cloudCanvas(seed: number, w: number, c: Color, sh: Color): HTMLCanvasElement {
  return cached(`cloud:${seed}:${w}:${c}:${sh}`, () => {
    const h = Math.round(w * 0.42);
    const p = new P(w, h + 2);
    const r = rng(seed);
    const n = Math.max(3, Math.round(w / 10));
    for (let i = 0; i < n; i++) {
      const cx = Math.round(w * 0.15 + (i / (n - 1)) * w * 0.7 + r.range(-3, 3));
      const rr = Math.round(r.range(h * 0.28, h * 0.5) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.8));
      p.circ(cx, h - rr, rr, c);
    }
    p.rect(Math.round(w * 0.08), h - 3, Math.round(w * 0.84), 3, c);
    // shade on bottom
    for (let x = 0; x < w; x++) for (let y = h - 3; y < h + 2; y++) {
      const d = p.ctx.getImageData(x, y, 1, 1).data;
      if (d[3] > 0 && (y > h - 2 || (x + y) % 2 === 0)) p.px(x, y, sh);
    }
    return p;
  });
}

export function birdFrames(c: Color): HTMLCanvasElement[] {
  return [0, 1].map((f) =>
    cached(`bird:${c}:${f}`, () => {
      const p = new P(7, 4);
      if (f === 0) { p.px(0, 0, c); p.px(1, 1, c); p.px(2, 2, c); p.px(3, 2, c); p.px(4, 2, c); p.px(5, 1, c); p.px(6, 0, c); }
      else { p.px(0, 2, c); p.px(1, 2, c); p.px(2, 2, c); p.px(3, 2, c); p.px(4, 2, c); p.px(5, 2, c); p.px(6, 2, c); p.px(2, 1, c); p.px(4, 1, c); }
      return p;
    }),
  );
}

export function seedOf(s: string) {
  return hashStr(s);
}
