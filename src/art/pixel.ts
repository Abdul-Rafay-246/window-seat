// Core pixel-art drawing toolkit. Everything in WINDOW SEAT is painted
// procedurally, pixel by pixel, onto small canvases that are later scaled up
// with nearest-neighbour filtering. Framework-agnostic: used by Phaser scenes
// (as textures) and by React (postcards, icons, map).

export type Color = string;

// ---------- deterministic randomness ----------
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo: number, hi: number) => lo + next() * (hi - lo),
    int: (lo: number, hi: number) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
  };
}
export type Rng = ReturnType<typeof rng>;

/** Smooth periodic 1D noise: sum of sines whose periods divide `period`, so it tiles seamlessly. */
export function periodicNoise(seed: number, period: number, octaves = 4) {
  const r = rng(seed);
  const waves: { f: number; p: number; a: number }[] = [];
  let amp = 1;
  for (let o = 0; o < octaves; o++) {
    const k = Math.max(1, Math.round((o + 1) * (1.5 + r.next() * 1.5) * (o + 1)));
    waves.push({ f: (Math.PI * 2 * k) / period, p: r.next() * Math.PI * 2, a: amp });
    amp *= 0.5;
  }
  const total = waves.reduce((s, w) => s + w.a, 0);
  return (x: number) => waves.reduce((s, w) => s + Math.sin(x * w.f + w.p) * w.a, 0) / total; // -1..1
}

// ---------- colour helpers ----------
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}
export function mix(a: Color, b: Color, t: number): Color {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export const shade = (c: Color, t: number) => (t >= 0 ? mix(c, '#ffffff', t) : mix(c, '#100818', -t));

// ---------- the canvas wrapper ----------
export class P {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Emissive draws (lit windows, lamps) applied after lighting so they stay bright at night. */
  emissive: ((p: P) => void)[] = [];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
  }

  rect(x: number, y: number, w: number, h: number, c: Color | null | undefined) {
    if (!c || w <= 0 || h <= 0) return;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  px(x: number, y: number, c: Color) {
    this.rect(x, y, 1, 1, c);
  }
  hl(x1: number, x2: number, y: number, c: Color) {
    const a = Math.round(Math.min(x1, x2)), b = Math.round(Math.max(x1, x2));
    this.rect(a, y, b - a + 1, 1, c);
  }
  vl(x: number, y1: number, y2: number, c: Color) {
    const a = Math.round(Math.min(y1, y2)), b = Math.round(Math.max(y1, y2));
    this.rect(x, a, 1, b - a + 1, c);
  }
  /** 1px outlined rectangle */
  box(x: number, y: number, w: number, h: number, c: Color) {
    this.hl(x, x + w - 1, y, c);
    this.hl(x, x + w - 1, y + h - 1, c);
    this.vl(x, y, y + h - 1, c);
    this.vl(x + w - 1, y, y + h - 1, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Color) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    this.ctx.fillStyle = c;
    for (let guard = 0; guard < 4000; guard++) {
      this.ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  circ(cx: number, cy: number, r: number, c: Color) {
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.5);
      this.rect(cx - w, cy + dy, w * 2 + 1, 1, c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Color) {
    for (let dy = -ry; dy <= ry; dy++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))) + 0.5);
      this.rect(cx - w, cy + dy, w * 2 + 1, 1, c);
    }
  }
  /** Upper half disc (dome). */
  dome(cx: number, baseY: number, r: number, c: Color, hl?: Color) {
    for (let dy = 0; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.5);
      this.rect(cx - w, baseY - dy, w * 2 + 1, 1, c);
      if (hl && dy > 1 && w > 1) this.px(cx - w + 1, baseY - dy, hl);
    }
  }
  /** Onion dome typical of Mughal architecture. */
  onion(cx: number, baseY: number, r: number, c: Color, hl?: Color, finial?: Color) {
    const h = Math.round(r * 1.7);
    for (let i = 0; i <= h; i++) {
      const t = i / h; // 0 at base, 1 at tip
      const w = Math.round(r * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) * (1 - t * 0.35));
      this.rect(cx - w, baseY - i, w * 2 + 1, 1, c);
      if (hl && w > 1) this.px(cx - w + 1, baseY - i, hl);
    }
    if (finial) {
      this.vl(cx, baseY - h - 3, baseY - h, finial);
      this.px(cx, baseY - h - 4, finial);
    }
  }
  /** Scanline polygon fill (crisp, no antialias). */
  poly(pts: [number, number][], c: Color) {
    if (pts.length < 3) return;
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    minY = Math.floor(minY); maxY = Math.ceil(maxY);
    this.ctx.fillStyle = c;
    for (let y = minY; y <= maxY; y++) {
      const yc = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
        if (b > a) this.ctx.fillRect(a, y, b - a, 1);
      }
    }
  }
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: Color) {
    this.poly([[x1, y1], [x2, y2], [x3, y3]], c);
  }
  /** Checkerboard dither between two colours. */
  dither(x: number, y: number, w: number, h: number, c1: Color, c2: Color, density = 0.5) {
    this.rect(x, y, w, h, c1);
    this.ctx.fillStyle = c2;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]][(y + j) & 3][(x + i) & 3] / 16;
        if (bayer < density) this.ctx.fillRect(x + i, y + j, 1, 1);
      }
  }
  /** Vertical gradient through colour stops with ordered-dither seams (classic pixel sky). */
  vgrad(x: number, y: number, w: number, h: number, stops: Color[]) {
    const bands = stops.length - 1;
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let j = 0; j < h; j++) {
      const t = (j / Math.max(1, h - 1)) * bands;
      const i0 = Math.min(bands - 1, Math.floor(t));
      const f = t - i0;
      // quantise into 6 steps per band, dithered
      const steps = 6;
      const q = f * steps;
      const qi = Math.floor(q);
      const qf = q - qi;
      const cA = mix(stops[i0], stops[i0 + 1], qi / steps);
      const cB = mix(stops[i0], stops[i0 + 1], Math.min(1, (qi + 1) / steps));
      for (let i = 0; i < w; i++) {
        const th = bayer[(y + j) & 3][(x + i) & 3] / 16;
        this.ctx.fillStyle = qf > th ? cB : cA;
        this.ctx.fillRect(x + i, y + j, 1, 1);
      }
    }
  }
  /** Fill columns from a height function down to baseY — mountains, hills, dunes. */
  ridge(x0: number, x1: number, baseY: number, height: (x: number) => number, c: Color, top?: Color) {
    for (let x = x0; x < x1; x++) {
      const hgt = Math.round(height(x));
      if (hgt <= 0) continue;
      this.rect(x, baseY - hgt, 1, hgt, c);
      if (top) this.px(x, baseY - hgt, top);
    }
  }
  /** Draw another canvas at integer position. */
  blit(src: HTMLCanvasElement | P, x: number, y: number, flip = false) {
    const c = src instanceof P ? src.canvas : src;
    if (flip) {
      this.ctx.save();
      this.ctx.translate(Math.round(x) + c.width, Math.round(y));
      this.ctx.scale(-1, 1);
      this.ctx.drawImage(c, 0, 0);
      this.ctx.restore();
    } else this.ctx.drawImage(c, Math.round(x), Math.round(y));
  }
  blitScaled(src: HTMLCanvasElement | P, x: number, y: number, w: number, h: number) {
    const c = src instanceof P ? src.canvas : src;
    this.ctx.drawImage(c, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  /** Squiggly pseudo-text, like tiny signage seen from afar. */
  squiggle(x: number, y: number, w: number, c: Color, seed = 1) {
    const r = rng(seed);
    let i = 0;
    while (i < w) {
      const len = r.int(2, 5);
      for (let k = 0; k < len && i + k < w; k++) this.px(x + i + k, y + (r.chance(0.3) ? -1 : 0), c);
      i += len + 1;
    }
  }

  /** Multiply-tint every opaque pixel (time-of-day lighting), then run emissive draws. */
  light(mult: [number, number, number], add: [number, number, number] = [0, 0, 0]) {
    if (!(mult[0] === 1 && mult[1] === 1 && mult[2] === 1 && add[0] === 0 && add[1] === 0 && add[2] === 0)) {
      const img = this.ctx.getImageData(0, 0, this.w, this.h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        d[i] = Math.min(255, d[i] * mult[0] + add[0]);
        d[i + 1] = Math.min(255, d[i + 1] * mult[1] + add[1]);
        d[i + 2] = Math.min(255, d[i + 2] * mult[2] + add[2]);
      }
      this.ctx.putImageData(img, 0, 0);
    }
    this.flushEmissive();
  }
  flushEmissive() {
    const list = this.emissive;
    this.emissive = [];
    for (const f of list) f(this);
  }
  /** Soft radial glow (dithered rings) — lamp halos. */
  glow(cx: number, cy: number, r: number, c: Color, strength = 0.5) {
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    this.ctx.fillStyle = c;
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y) / r;
        if (d > 1) continue;
        const v = (1 - d) * strength * 1.6;
        const X = Math.round(cx + x), Y = Math.round(cy + y);
        if (v > bayer[Y & 3][X & 3] / 16) this.ctx.fillRect(X, Y, 1, 1);
      }
  }
  /** Smooth radial light (used for additive lamp halos). */
  softGlow(cx: number, cy: number, r: number, c: Color, alpha = 0.5) {
    const [R, G, B] = hexToRgb(c);
    const g = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
    g.addColorStop(0.45, `rgba(${R},${G},${B},${alpha * 0.35})`);
    g.addColorStop(1, `rgba(${R},${G},${B},0)`);
    this.ctx.fillStyle = g;
    this.ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  /** Turn every opaque pixel into a single colour (silhouettes for uncollected postcards). */
  silhouette(c: Color) {
    this.ctx.globalCompositeOperation = 'source-atop';
    this.rect(0, 0, this.w, this.h, c);
    this.ctx.globalCompositeOperation = 'source-over';
  }
  toDataURL() {
    return this.canvas.toDataURL();
  }
}

/** Cache so identical art is painted only once per session. */
const cache = new Map<string, HTMLCanvasElement>();
export function cached(key: string, paint: () => P | HTMLCanvasElement): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    const r = paint();
    c = r instanceof P ? r.canvas : r;
    cache.set(key, c);
  }
  return c;
}
