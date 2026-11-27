import { P, mix, hashStr, cached } from './pixel';
import { SKIES } from './palette';
import { drawFar, drawTree, drawHouses } from './scenery';
import { landmarkCanvas, LANDMARKS } from './landmarks';
import { CITY } from '../data/cities';

// Postcard illustration: the city's landmark framed by its sky and trees.
export const PC_W = 176;
export const PC_H = 108;

export function postcardArt(cityId: string, silhouette = false): HTMLCanvasElement {
  return cached(`pc:${cityId}:${silhouette}`, () => {
    const c = CITY[cityId];
    const sky = SKIES[c.scene.tod];
    const seed = hashStr(cityId);
    const p = new P(PC_W, PC_H);
    p.vgrad(0, 0, PC_W, 84, sky.stops);
    p.rect(0, 84, PC_W, PC_H - 84, sky.horizon);
    if (sky.sun) { p.glow(130, 30, 16, sky.sun, 0.3); p.circ(130, 30, 7, sky.sun); }
    if (sky.moon) { p.circ(140, 20, 6, '#f6efd2'); p.circ(143, 18, 5, sky.stops[1]); for (let i = 0; i < 40; i++) p.px((seed * (i + 3)) % PC_W, (seed * (i + 7)) % 60, '#cfd4f0'); }
    c.scene.far.slice(0, 2).forEach((k, i) => drawFar(p, k, 92 - i * 2, { sky: sky.horizon, far: sky.far, seed: seed + i }));
    const lm = c.scene.landmarks[0];
    if (lm && LANDMARKS[lm.id]) {
      const can = landmarkCanvas(lm.id);
      const s = Math.min(1, 118 / can.width, 78 / can.height);
      p.blitScaled(can, (PC_W - can.width * s) / 2, 96 - can.height * s, can.width * s, can.height * s);
    }
    drawHouses(p, c.scene.houses, 0, 26, 98, seed + 5);
    drawHouses(p, c.scene.houses, 150, PC_W, 98, seed + 6);
    p.rect(0, 96, PC_W, PC_H - 96, mix('#6f8a52', sky.horizon, 0.2));
    drawTree(p, c.scene.trees[0], 14, 104, 40, seed + 1);
    drawTree(p, c.scene.trees[1 % c.scene.trees.length], 162, 104, 34, seed + 2);
    p.light(sky.light, sky.add);
    if (silhouette) {
      p.silhouette('#3b3346');
    }
    return p;
  });
}
