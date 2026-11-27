import { P, Color } from './pixel';

// Hand-made 5x7 bitmap font for station signs, postcards and tickets.
const G: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  '-': [0, 0, 0, 31, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0],
  "'": [4, 4, 8, 0, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16], '!': [4, 4, 4, 4, 4, 0, 4],
  '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2], ',': [0, 0, 0, 0, 12, 4, 8],
};

// Compact 3x5 font for tiny labels (clock faces, tickets, timetables).
const S: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7], '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [6, 1, 2, 4, 7], '3': [6, 1, 2, 1, 6],
  '4': [5, 5, 7, 1, 1], '5': [7, 4, 6, 1, 6], '6': [3, 4, 7, 5, 7], '7': [7, 1, 2, 2, 2], '8': [7, 5, 7, 5, 7],
  '9': [7, 5, 7, 1, 6], '-': [0, 0, 7, 0, 0], ':': [0, 2, 0, 2, 0], '.': [0, 0, 0, 0, 2], '/': [1, 1, 2, 4, 4],
  '>': [4, 2, 1, 2, 4],
};

export function textWidth(text: string, small = false): number {
  const cw = small ? 4 : 6;
  return Math.max(0, text.length * cw - 1);
}

export function drawText(p: P, text: string, x: number, y: number, c: Color, opts: { small?: boolean; scale?: number; shadow?: Color } = {}) {
  const small = !!opts.small;
  const font = small ? S : G;
  const gw = small ? 3 : 5;
  const s = opts.scale ?? 1;
  let cx = Math.round(x);
  for (const ch of text.toUpperCase()) {
    const g = font[ch];
    if (g) {
      for (let row = 0; row < g.length; row++)
        for (let col = 0; col < gw; col++)
          if (g[row] & (1 << (gw - 1 - col))) {
            if (opts.shadow) p.rect(cx + col * s + s, y + row * s + s, s, s, opts.shadow);
            p.rect(cx + col * s, y + row * s, s, s, c);
          }
    }
    cx += (gw + 1) * s;
  }
}

export function drawTextCentered(p: P, text: string, cx: number, y: number, c: Color, opts: { small?: boolean; scale?: number; shadow?: Color } = {}) {
  const w = textWidth(text, opts.small) * (opts.scale ?? 1);
  drawText(p, text, Math.round(cx - w / 2), y, c, opts);
}

/**
 * Urdu (Nastaliq/Naskh) text rendered through the browser's shaping engine,
 * then hard-thresholded so it becomes crisp single-colour pixels like the
 * rest of the art.
 */
export function drawUrdu(p: P, text: string, cx: number, cy: number, c: Color, size = 11) {
  const tmp = document.createElement('canvas');
  const W = Math.max(8, size * text.length + 16), H = size * 2 + 8;
  tmp.width = W;
  tmp.height = H;
  const t = tmp.getContext('2d', { willReadFrequently: true })!;
  t.font = `bold ${size}px "Noto Naskh Arabic", "Segoe UI", Tahoma, "Arial Unicode MS", Arial, sans-serif`;
  t.textAlign = 'center';
  t.textBaseline = 'middle';
  t.fillStyle = '#000';
  t.fillText(text, W / 2, H / 2);
  const img = t.getImageData(0, 0, W, H);
  // find bounds
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (img.data[(y * W + x) * 4 + 3] > 110) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
  if (maxX < minX) return;
  const ox = Math.round(cx - (maxX - minX + 1) / 2) - minX;
  const oy = Math.round(cy - (maxY - minY + 1) / 2) - minY;
  p.ctx.fillStyle = c;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++)
      if (img.data[(y * W + x) * 4 + 3] > 110) p.ctx.fillRect(ox + x, oy + y, 1, 1);
}
