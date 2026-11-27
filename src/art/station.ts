import { P, Color, mix, shade, rng, hashStr } from './pixel';
import { SKIES, STYLES, StylePalette, weatherSky, SkyDef } from './palette';
import { drawFar, drawHouses, drawTree } from './scenery';
import { hazedLandmark, LANDMARKS, archOpening } from './landmarks';
import { drawText, drawTextCentered, drawUrdu, textWidth } from './font';
import type { CityDef, StationStyle, Stall, Weather, TimeOfDay } from '../data/types';

// ---------------------------------------------------------------------------
// Station composer. Builds the layered pixel-art station scene for any city,
// following the reference composition: canopy over a platform, station sign,
// clock, bench, refreshment stall, a waiting character, background scenery
// and a track in the foreground.
//
// World is 640x360. At rest the camera frames x 80..560, y 0..270.
// The train track used for arrivals sits at y~336, only seen when zoomed out.
// ---------------------------------------------------------------------------

export const WORLD_W = 640;
export const WORLD_H = 360;
export const VIEW_X = 80;
export const PLATFORM_TOP = 204;
export const FEET_Y = 216;
export const TRAIN_RAIL_Y = 338;

export interface StationArt {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  station: HTMLCanvasElement;
  front: HTMLCanvasElement;
  skyDef: SkyDef;
  anchors: {
    characterX: number;
    playerX: number;
    lamps: [number, number][];
    steam: [number, number] | null;
    critter: [number, number];
    sun: [number, number] | null;
    benchX: number;
    walkMin: number;
    walkMax: number;
  };
}

export function lightingFor(tod: TimeOfDay, weather: Weather): SkyDef {
  return weatherSky(SKIES[tod], weather);
}

export function buildStation(city: CityDef, tod: TimeOfDay, weather: Weather): StationArt {
  const sc = city.scene;
  const sky = lightingFor(tod, weather);
  const pal = STYLES[sc.style];
  const seed = hashStr(city.id);
  const night = tod === 'night';
  const lightUp = (p: P) => p.light(sky.light, sky.add);

  // ---------- SKY ----------
  const skyP = new P(WORLD_W, WORLD_H);
  skyP.vgrad(0, 0, WORLD_W, 230, sky.stops);
  skyP.rect(0, 230, WORLD_W, WORLD_H - 230, sky.horizon);
  let sun: [number, number] | null = null;
  if (sky.sun) {
    const sx = tod === 'sunrise' ? 150 : tod === 'sunset' ? 500 : 470;
    const sy = tod === 'sunrise' || tod === 'sunset' ? 150 : 46;
    skyP.glow(sx, sy, 26, mix(sky.sun, sky.stops[3], 0.3), 0.35);
    skyP.circ(sx, sy, tod === 'sunset' || tod === 'sunrise' ? 12 : 9, sky.sun);
    sun = [sx, sy];
  }
  if (sky.moon) {
    const r = rng(seed);
    for (let i = 0; i < 160; i++) skyP.px(r.int(0, WORLD_W), r.int(0, 170), r.chance(0.2) ? '#ffffff' : '#a9b0e0');
    skyP.circ(470, 52, 9, '#f6efd2');
    skyP.circ(474, 49, 8, sky.stops[1]);
    skyP.glow(470, 52, 22, '#6e74b8', 0.25);
  }

  // ---------- FAR ----------
  const farP = new P(WORLD_W, WORLD_H);
  const farBase = 196;
  sc.far.forEach((k, i) => drawFar(farP, k, farBase - i * 2, { sky: sky.horizon, far: sky.far, seed: seed + i * 31, snow: weather === 'snow' }));
  // secondary landmarks: small and hazy, seen through the gap under the canopy on the left
  sc.landmarks.slice(1).forEach((lm) => {
    const def = LANDMARKS[lm.id];
    if (!def) return;
    const can = hazedLandmark(lm.id, sky.horizon, night ? 0.15 : 0.32);
    const s = Math.min(0.7, 70 / def.h);
    farP.blitScaled(can, 140 - (def.w * s) / 2, 186 - def.h * s, def.w * s, def.h * s);
  });
  lightUp(farP);

  // ---------- MID: houses, trees, poles, fence ----------
  const midP = new P(WORLD_W, WORLD_H);
  const tint = (c: Color) => c;
  const r = rng(seed + 99);
  drawHouses(midP, sc.houses, 0, 200, 201, seed + 1, tint, night);
  // the city's main landmark fills the clearing to the right of the canopy
  const main = sc.landmarks[0];
  if (main && LANDMARKS[main.id]) {
    const def = LANDMARKS[main.id];
    const s = Math.min(1.35, 104 / def.h, 150 / def.w);
    const can = hazedLandmark(main.id, sky.horizon, night ? 0.06 : 0.1);
    midP.blitScaled(can, 522 - (def.w * s) / 2, 198 - def.h * s, def.w * s, def.h * s);
  }
  drawHouses(midP, sc.houses, 584, WORLD_W, 201, seed + 2, tint, night);
  // trees: framing trees at the edges like the reference
  const trees = sc.trees;
  const tAt = (x: number, size: number, k = 0) => drawTree(midP, trees[k % trees.length], x, 202, size, seed + x);
  tAt(40, 46, 1); tAt(150, 30, 0); tAt(470, 28, 2); tAt(574, 40, 1);
  // big hero tree peeking in from the right edge
  drawTree(midP, trees[0], 618, 202, 96, seed + 7);
  // utility pole + sagging wires
  midP.rect(110, 120, 3, 84, '#4a4048');
  midP.rect(102, 126, 19, 2, '#4a4048');
  midP.rect(104, 134, 15, 2, '#4a4048');
  for (const y0 of [126, 134]) for (let x = -10; x < 110; x++) midP.px(x, y0 + 1 + Math.round(Math.sin(((x + 10) / 120) * Math.PI) * 8), '#3a3440');
  // fence behind platform (open areas)
  for (let x = 0; x < WORLD_W; x += 8) {
    if (x > 176 && x < 440) continue;
    midP.rect(x, 186, 2, 18, mix(pal.pillar, '#ffffff', 0.25));
  }
  midP.rect(0, 188, 176, 2, mix(pal.pillar, '#ffffff', 0.35));
  midP.rect(0, 196, 176, 2, mix(pal.pillar, '#ffffff', 0.25));
  midP.rect(440, 188, 200, 2, mix(pal.pillar, '#ffffff', 0.35));
  midP.rect(440, 196, 200, 2, mix(pal.pillar, '#ffffff', 0.25));
  // signal post on the right
  midP.rect(548, 150, 3, 54, '#3a3a3a');
  midP.rect(544, 140, 11, 14, '#2b2b2b');
  midP.circ(549, 144, 2, '#3a1a1a');
  midP.circ(549, 150, 2, '#1a3a1a');
  midP.emissive.push((p) => { p.circ(549, 144, 1, '#ff5a4a'); if (night) p.glow(549, 144, 6, '#ff5a4a', 0.4); });
  lightUp(midP);

  // ---------- STATION ----------
  const st = new P(WORLD_W, WORLD_H);
  paintFacade(st, sc.style, pal, seed, night);
  paintCanopyAndWall(st, city, pal, seed, night);
  const lamps: [number, number][] = [[136, 118], [158, 118], [372, 118], [394, 118], [250, 118]];
  for (const [x, y] of lamps) {
    st.rect(x - 6, y - 2, 12, 3, '#3a3a40');
    st.emissive.push((p) => p.rect(x - 5, y, 10, 2, night ? '#fff3c0' : '#bfeee0'));
  }
  const steam = paintStall(st, sc.stall, 186, pal, city, night);
  paintBench(st, 456, sc.accent);
  paintClock(st, 462, pal);
  lightUp(st);

  // ---------- FRONT: platform + tracks ----------
  const fr = new P(WORLD_W, WORLD_H);
  paintPlatform(fr, pal, seed, city);
  lightUp(fr);

  return {
    sky: skyP.canvas, far: farP.canvas, mid: midP.canvas, station: st.canvas, front: fr.canvas, skyDef: sky,
    anchors: {
      characterX: 336 + r.int(-8, 8), playerX: 140, lamps, steam, critter: [300 + r.int(-60, 60) > 330 ? 410 : 250, FEET_Y + 4],
      sun, benchX: 456, walkMin: 92, walkMax: 548,
    },
  };
}

// ---------------------------------------------------------------------------
function paintFacade(p: P, style: StationStyle, pal: StylePalette, seed: number, night: boolean) {
  const x0 = 196, x1 = 444, base = 112;
  const w = x1 - x0;
  const lit = (x: number, y: number, ww: number, hh: number) => {
    p.rect(x, y, ww, hh, pal.window);
    if (night) p.emissive.push((q) => q.rect(x, y, ww, hh, pal.windowLit));
    else p.px(x, y, mix(pal.window, '#ffffff', 0.4));
  };
  const crenel = (x: number, y: number, ww: number, c: Color) => { for (let i = 0; i < ww; i += 4) p.rect(x + i, y - 3, 2, 3, c); };
  switch (style) {
    case 'colonial-red':
    case 'brick': {
      p.rect(x0, 56, w, base - 56, pal.wall);
      p.rect(x0, 56, w, 2, pal.trim);
      for (let x = x0 + 8; x < x1 - 8; x += 14) { archOpening(p, x, 70, 8, 16, pal.wallShade); lit(x + 2, 76, 4, 9); }
      for (let y = 62; y < base; y += 4) for (let x = x0 + ((y / 4) % 2) * 3; x < x1; x += 6) p.px(x, y, pal.wallShade);
      if (style === 'colonial-red') {
        for (const tx of [x0 - 6, x1 - 30, x0 + w / 2 - 18]) {
          const big = tx === x0 + w / 2 - 18;
          const top = big ? 26 : 34;
          p.rect(tx, top, big ? 36 : 36, base - top, pal.wallLight);
          p.rect(tx + (big ? 30 : 30), top, 6, base - top, pal.wallShade);
          crenel(tx, top, 36, pal.wallLight);
          p.rect(tx, top + 6, 36, 2, pal.trim);
          for (let x = tx + 6; x < tx + 30; x += 10) { archOpening(p, x, top + 14, 6, 14, pal.wallShade); lit(x + 1, top + 19, 4, 8); }
        }
        p.circ(x0 + w / 2, 42, 6, pal.trim);
        p.px(x0 + w / 2, 39, '#333'); p.px(x0 + w / 2 + 1, 42, '#333');
      } else {
        p.poly([[x0 - 4, 56], [x0 + w / 2, 30], [x1 + 4, 56]], pal.roof);
        p.rect(x1 - 50, 28, 8, 20, pal.wallShade);
      }
      break;
    }
    case 'colonial-cream': {
      p.rect(x0, 60, w, base - 60, pal.wall);
      p.rect(x0, 58, w, 3, pal.trim);
      for (let x = x0 + 6; x < x1 - 6; x += 12) { archOpening(p, x, 68, 8, 20, pal.wallShade); lit(x + 2, 74, 4, 12); }
      p.rect(x0, 92, w, 2, pal.trim);
      const cx = x0 + w / 2;
      p.rect(cx - 14, 18, 28, 44, pal.wallLight);
      p.rect(cx + 8, 18, 6, 44, pal.wallShade);
      p.tri(cx - 17, 18, cx, 4, cx + 17, 18, pal.roof);
      p.circ(cx, 30, 7, '#ffffff');
      p.box(cx - 7, 23, 15, 15, pal.trimShade);
      p.vl(cx, 25, 30, '#333'); p.hl(cx, cx + 4, 30, '#333');
      p.rect(cx - 10, 44, 20, 2, pal.trim);
      archOpening(p, cx - 6, 48, 12, 14, pal.wallShade);
      for (const sx of [x0 + 10, x1 - 26]) { p.tri(sx - 4, 60, sx + 8, 48, sx + 20, 60, pal.wallLight); p.hl(sx - 4, sx + 20, 60, pal.trim); }
      break;
    }
    case 'mughal':
    case 'blue-tile': {
      p.rect(x0, 54, w, base - 54, pal.wall);
      p.rect(x0, 54, w, 3, pal.trim);
      if (style === 'blue-tile') for (let x = x0; x < x1; x += 4) { p.rect(x, 62, 2, 2, pal.trim); p.rect(x + 2, 64, 2, 2, '#f2ede2'); }
      for (let x = x0 + 8; x < x1 - 8; x += 16) { archOpening(p, x, 72, 10, 22, pal.wallShade); archOpening(p, x + 2, 75, 6, 19, pal.trim); lit(x + 3, 82, 4, 10); }
      const cx = x0 + w / 2;
      p.rect(cx - 26, 30, 52, 26, pal.wallLight);
      p.box(cx - 26, 30, 52, 26, pal.trim);
      archOpening(p, cx - 12, 34, 24, 22, pal.wallShade);
      p.onion(cx, 30, 14, style === 'blue-tile' ? '#3a7fc2' : '#f1e9da', style === 'blue-tile' ? '#6aa8de' : '#ffffff', '#d9b25a');
      for (const sx of [x0 + 6, x1 - 6, cx - 30, cx + 30]) { p.rect(sx - 3, 40, 7, 14, pal.trim); p.dome(sx, 40, 4, style === 'blue-tile' ? '#3a7fc2' : '#f1e9da'); p.px(sx, 34, '#d9b25a'); }
      break;
    }
    case 'modern': {
      p.rect(x0 - 10, 50, w + 20, base - 50, pal.wall);
      p.rect(x0 - 10, 46, w + 20, 5, pal.trim);
      for (let x = x0; x < x1; x += 12) { p.rect(x, 58, 10, 44, pal.window); p.vl(x + 5, 58, 101, mix(pal.window, '#ffffff', 0.3)); if (night) p.emissive.push((q) => q.rect(x, 58, 10, 44, mix(pal.windowLit, pal.window, 0.4))); }
      for (let x = x0; x < x1; x += 10) p.rect(x, 40, 8, 5, '#3f5a7a');
      p.rect(x0 + w / 2 - 20, 30, 40, 16, pal.wallLight);
      p.rect(x0 + w / 2 - 20, 30, 40, 2, pal.trim);
      break;
    }
    case 'hill': {
      p.rect(x0, 62, w, base - 62, pal.wall);
      for (let y = 64; y < base; y += 5) for (let x = x0 + ((y / 5) % 2) * 4; x < x1; x += 8) p.rect(x, y, 6, 4, mix(pal.wall, pal.wallLight, ((x * 7 + y) % 3) / 3));
      for (const [gx, gw] of [[x0 + 4, 70], [x0 + w / 2 - 40, 80], [x1 - 74, 70]] as const) {
        p.poly([[gx - 6, 64], [gx + gw / 2, 24], [gx + gw + 6, 64]], pal.roof);
        p.poly([[gx + gw / 2, 24], [gx + gw + 6, 64], [gx + gw / 2, 64]], pal.roofShade);
        for (let i = 0; i < 6; i++) p.line(gx - 6 + i * 2, 64, gx + gw / 2, 24 + i, pal.roofLight);
        p.rect(gx + gw / 2 - 6, 46, 12, 10, pal.trim);
        lit(gx + gw / 2 - 4, 48, 8, 6);
      }
      p.rect(x1 - 30, 20, 8, 20, '#7a6a5a');
      break;
    }
    case 'frontier': {
      p.rect(x0, 44, w, base - 44, pal.wall);
      crenel(x0, 44, w, pal.wall);
      for (let x = x0 + 10; x < x1 - 20; x += 30) {
        p.rect(x, 56, 22, 18, pal.trim);
        p.rect(x - 2, 74, 26, 3, pal.trimShade);
        for (let k = x + 2; k < x + 20; k += 4) { p.rect(k, 58, 2, 14, pal.trimShade); }
        lit(x + 4, 60, 14, 8);
        for (let k = x; k < x + 22; k += 2) p.px(k, 56, pal.wallLight);
      }
      for (let x = x0 + 6; x < x1; x += 14) { archOpening(p, x, 86, 8, 16, pal.wallShade); }
      p.rect(x0 + w / 2 - 10, 26, 20, 20, pal.wallLight);
      crenel(x0 + w / 2 - 10, 26, 20, pal.wallLight);
      break;
    }
    case 'desert': {
      p.rect(x0, 50, w, base - 50, pal.wall);
      crenel(x0, 50, w, pal.wall);
      for (const bx of [x0 - 8, x0 + w / 2 - 14, x1 - 20]) {
        p.rect(bx, 30, 28, base - 30, pal.wallLight);
        p.rect(bx + 22, 30, 6, base - 30, pal.wallShade);
        crenel(bx, 30, 28, pal.wallLight);
        p.rect(bx + 11, 40, 5, 8, pal.wallShade);
      }
      for (let x = x0 + 30; x < x1 - 30; x += 16) { archOpening(p, x, 66, 8, 18, pal.wallShade); lit(x + 2, 72, 4, 10); }
      break;
    }
    case 'sindhi': {
      p.rect(x0, 56, w, base - 56, pal.wall);
      p.rect(x0, 56, w, 3, pal.trim);
      for (let x = x0 + 8; x < x1 - 8; x += 18) {
        p.rect(x, 52 - 18, 10, 18, pal.wallShade);
        p.tri(x, 34, x + 10, 34, x + 10, 27, pal.trimShade);
        p.rect(x + 2, 66, 8, 14, pal.trim);
        lit(x + 3, 68, 6, 10);
      }
      for (let x = x0; x < x1; x += 6) { p.px(x, 60, '#a2312c'); p.px(x + 3, 61, '#f2d24a'); }
      break;
    }
    case 'baloch': {
      p.rect(x0, 58, w, base - 58, pal.wall);
      p.rect(x0 - 4, 54, w + 8, 4, pal.wallShade);
      for (let x = x0 + 4; x < x1 - 4; x += 14) { p.rect(x, 66, 8, 12, pal.trim); lit(x + 1, 67, 6, 10); }
      p.rect(x0 + w / 2 - 22, 36, 44, 22, pal.wallLight);
      p.rect(x0 + w / 2 - 24, 32, 48, 4, pal.wallShade);
      p.dome(x0 + w / 2, 32, 8, pal.wallLight);
      for (let x = x0; x < x1; x += 5) p.px(x, 82, pal.trimShade);
      break;
    }
  }
  // roof-line flag pole with a green-and-white flag
  const fx = 436;
  p.vl(fx, 6, 56, '#8a8a8a');
  p.rect(fx + 1, 6, 12, 8, '#1f6b3c');
  p.rect(fx + 1, 6, 3, 8, '#f4f4f4');
  p.px(fx + 8, 9, '#f4f4f4'); p.px(fx + 9, 8, '#f4f4f4'); p.px(fx + 7, 10, '#f4f4f4');
}

function paintCanopyAndWall(p: P, city: CityDef, pal: StylePalette, seed: number, night: boolean) {
  const cx0 = 92, cx1 = 474;
  // back wall under canopy
  p.rect(176, 112, 264, PLATFORM_TOP - 112, pal.wallShade);
  p.rect(176, 112, 264, 6, shade(pal.wallShade, -0.25));
  // wainscot panels
  p.rect(176, 170, 264, PLATFORM_TOP - 170, shade(pal.wallShade, -0.12));
  for (let x = 180; x < 440; x += 22) p.box(x, 174, 18, 26, shade(pal.wallShade, -0.22));
  // vertical boards like the reference
  for (let x = 300; x < 440; x += 6) p.vl(x, 118, 168, shade(pal.wallShade, -0.08));
  // doorway (dark interior) with exit arrow
  p.rect(250, 128, 30, PLATFORM_TOP - 128, '#231d2a');
  p.rect(248, 126, 34, 2, pal.trim);
  p.rect(250, 128, 30, 3, '#3a3040');
  // window with grille
  p.rect(398, 132, 30, 22, pal.window);
  for (let x = 400; x < 428; x += 4) p.vl(x, 132, 153, shade(pal.window, -0.25));
  p.box(397, 131, 32, 24, pal.trim);
  if (night) p.emissive.push((q) => { q.rect(398, 132, 30, 22, pal.windowLit); for (let x = 400; x < 428; x += 4) q.vl(x, 132, 153, shade(pal.windowLit, -0.35)); });
  // timetable board
  p.rect(300, 146, 40, 24, '#1f2a24');
  p.box(299, 145, 42, 26, '#6b5a42');
  drawText(p, 'DEP', 303, 148, '#f2d24a', { small: true });
  const r = rng(seed + 5);
  for (let i = 0; i < 3; i++) {
    const hh = String(r.int(5, 22)).padStart(2, '0'), mm = String(r.int(0, 5) * 10).padStart(2, '0');
    drawText(p, `${hh}:${mm}`, 303, 155 + i * 5, '#e8e4d0', { small: true });
    p.squiggle(325, 157 + i * 5, 12, '#a9c4a8', seed + i);
  }
  // fire buckets (classic red sand buckets)
  p.rect(352, 160, 26, 2, '#5a4a3a');
  for (let i = 0; i < 4; i++) { p.rect(353 + i * 6, 162, 5, 6, '#c0392b'); p.hl(353 + i * 6, 357 + i * 6, 162, '#e0574a'); }
  drawText(p, 'FIRE', 356, 152, '#c0392b', { small: true });
  // poster
  p.rect(368, 124, 22, 28, '#efe2c4');
  p.rect(370, 126, 18, 14, city.scene.accent);
  p.circ(379, 133, 4, '#f6e7b0');
  p.squiggle(370, 144, 18, '#6b5a4a', seed + 3);
  p.squiggle(370, 148, 14, '#6b5a4a', seed + 4);

  // canopy roof
  const roofTop = 98, fascia = 104;
  p.poly([[cx0 - 6, fascia], [cx0 + 10, roofTop], [cx1 - 10, roofTop], [cx1 + 6, fascia]], pal.roofLight);
  p.rect(cx0 - 6, fascia, cx1 - cx0 + 12, 8, pal.roof);
  p.rect(cx0 - 6, fascia + 6, cx1 - cx0 + 12, 2, pal.roofShade);
  for (let x = cx0; x < cx1; x += 8) p.vl(x, fascia + 1, fascia + 4, pal.roofShade);
  // underside shadow band
  p.dither(cx0 - 6, 112, cx1 - cx0 + 12, 4, shade(pal.roofShade, -0.3), shade(pal.wallShade, -0.3), 0.5);
  // pillars with brackets
  for (const x of [100, 176, 300, 466]) {
    p.rect(x - 2, 112, 5, PLATFORM_TOP - 112, pal.pillar);
    p.rect(x + 2, 112, 1, PLATFORM_TOP - 112, pal.pillarShade);
    p.line(x - 10, 113, x, 122, pal.pillar);
    p.line(x + 10, 113, x, 122, pal.pillar);
    p.rect(x - 4, PLATFORM_TOP - 4, 9, 4, pal.pillarShade);
  }
  // 'EXIT' style sign on first pillar (Urdu "Bahar" + arrow)
  p.rect(92, 150, 18, 18, '#e8e2d4');
  drawUrdu(p, 'باہر', 101, 156, '#3a3a44', 8);
  p.hl(95, 106, 163, '#3a3a44'); p.px(96, 162, '#3a3a44'); p.px(96, 164, '#3a3a44');

  // ---- STATION NAME SIGN ----
  const name = city.name.toUpperCase();
  const tw = textWidth(name);
  const sw = Math.max(74, tw + 16), sh = 30;
  const sx = Math.round(330 - sw / 2), sy = 118;
  p.vl(sx + 8, 112, sy, '#3a3a40');
  p.vl(sx + sw - 9, 112, sy, '#3a3a40');
  p.rect(sx, sy, sw, sh, city.scene.style === 'modern' ? pal.sign : pal.sign);
  p.box(sx, sy, sw, sh, pal.signBorder);
  p.box(sx + 1, sy + 1, sw - 2, sh - 2, shade(pal.sign, -0.25));
  drawUrdu(p, city.urdu, 330, sy + 9, pal.signText, 11);
  drawTextCentered(p, name, 330, sy + 19, pal.signText);
  if (night) p.emissive.push((q) => { q.glow(330, sy + sh / 2, 34, '#fff3c0', 0.12); });
}

function paintStall(p: P, kind: Stall, x: number, pal: StylePalette, city: CityDef, night: boolean): [number, number] | null {
  const base = PLATFORM_TOP;
  switch (kind) {
    case 'vending': {
      p.rect(x, base - 52, 34, 52, '#c0392b');
      p.rect(x + 1, base - 51, 32, 2, '#e0574a');
      p.rect(x + 3, base - 46, 20, 30, '#f4ecdc');
      const cols = ['#4f9a5a', '#e8a23a', '#3f7fc2', '#e05a5a', '#f2d24a'];
      for (let row = 0; row < 3; row++) {
        p.hl(x + 3, x + 22, base - 46 + row * 10 + 9, '#9a9a9a');
        for (let i = 0; i < 5; i++) { const c = cols[(i + row * 2) % 5]; p.rect(x + 4 + i * 4, base - 44 + row * 10, 2, 6, c); p.px(x + 4 + i * 4, base - 45 + row * 10, '#ffffff'); }
      }
      p.rect(x + 25, base - 44, 6, 10, '#2b2b2b');
      for (let i = 0; i < 4; i++) p.rect(x + 26, base - 32 + i * 3, 4, 2, '#e8e4dc');
      p.rect(x + 4, base - 12, 26, 6, '#2b2b2b');
      p.rect(x + 6, base - 18, 14, 4, '#f2d24a');
      if (night) p.emissive.push((q) => { q.rect(x + 3, base - 46, 20, 30, '#fffbe8'); for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) q.rect(x + 4 + i * 4, base - 44 + row * 10, 2, 6, cols[(i + row * 2) % 5]); q.glow(x + 17, base - 30, 24, '#fff3c0', 0.18); });
      p.rect(x + 38, base - 16, 10, 16, '#e8e8e0'); p.rect(x + 38, base - 16, 10, 3, '#4f9a5a'); p.rect(x + 39, base - 10, 8, 2, '#c0392b');
      return null;
    }
    case 'chai': {
      const wd = '#8a5a36', wd2 = '#6b4329';
      p.rect(x, base - 30, 44, 30, wd);
      p.rect(x, base - 30, 44, 3, wd2);
      for (let i = x + 2; i < x + 44; i += 6) p.vl(i, base - 26, base - 1, wd2);
      p.rect(x - 2, base - 58, 48, 6, '#c0392b');
      for (let i = 0; i < 48; i += 6) p.rect(x - 2 + i, base - 52, 3, 3, '#f2ede2');
      p.vl(x, base - 52, base - 30, wd2); p.vl(x + 43, base - 52, base - 30, wd2);
      drawText(p, 'CHAI', x + 10, base - 58 + 0, '#f6efe0', { small: true });
      p.rect(x + 4, base - 36, 10, 6, '#3a3a3a'); // stove
      p.rect(x + 5, base - 42, 8, 6, '#c9c9c9'); p.rect(x + 13, base - 41, 3, 1, '#c9c9c9'); p.rect(x + 7, base - 44, 4, 2, '#b0b0b0');
      for (let i = 0; i < 4; i++) { p.rect(x + 20 + i * 5, base - 34, 3, 4, '#f4f0e6'); p.px(x + 21 + i * 5, base - 34, '#b56a3a'); }
      p.rect(x + 36, base - 40, 5, 10, '#d9b25a');
      if (night) p.emissive.push((q) => { q.px(x + 8, base - 35, '#ff9a3a'); q.px(x + 10, base - 35, '#ffcf5a'); q.glow(x + 9, base - 36, 8, '#ff9a3a', 0.3); });
      return [x + 9, base - 46];
    }
    case 'fruit': {
      p.rect(x, base - 22, 46, 10, '#7a5a3a');
      p.rect(x + 2, base - 12, 3, 12, '#5a3e2a'); p.rect(x + 41, base - 12, 3, 12, '#5a3e2a');
      p.circ(x + 6, base - 4, 4, '#3a3a3a'); p.circ(x + 40, base - 4, 4, '#3a3a3a');
      const fr = city.region === 'Punjab' ? ['#f2a031', '#e8c23a'] : ['#e8c23a', '#7fb04a'];
      for (let i = 0; i < 12; i++) p.circ(x + 4 + (i % 6) * 7, base - 25 - Math.floor(i / 6) * 4, 2, fr[i % 2]);
      p.rect(x - 2, base - 44, 50, 4, '#2f7a66'); p.vl(x + 2, base - 40, base - 22, '#5a3e2a'); p.vl(x + 43, base - 40, base - 22, '#5a3e2a');
      return null;
    }
    case 'books': {
      p.rect(x, base - 50, 46, 50, '#5a3e2a');
      p.rect(x + 2, base - 48, 42, 46, '#3a2a20');
      for (let row = 0; row < 4; row++) {
        p.hl(x + 2, x + 43, base - 38 + row * 11, '#7a5a3a');
        for (let i = 0; i < 10; i++) p.rect(x + 3 + i * 4, base - 47 + row * 11, 3, 9, ['#c0453a', '#3f6fa8', '#e8c25a', '#4f9a5a', '#efe2c4'][(i + row) % 5]);
      }
      p.rect(x - 2, base - 56, 50, 7, '#2f6c52');
      drawText(p, 'BOOKS', x + 13, base - 55, '#f2ead2', { small: true });
      return null;
    }
    case 'cooler': {
      p.rect(x + 6, base - 40, 26, 40, '#b8c0c4');
      p.rect(x + 6, base - 40, 26, 3, '#dde2e4');
      p.rect(x + 30, base - 40, 2, 40, '#8f989c');
      p.rect(x + 12, base - 24, 3, 4, '#5a6266'); p.rect(x + 22, base - 24, 3, 4, '#5a6266');
      p.rect(x + 6, base - 52, 26, 10, '#2f5f9a');
      drawUrdu(p, 'ٹھنڈا پانی', x + 19, base - 47, '#ffffff', 7);
      p.rect(x + 9, base - 34, 20, 6, '#e8e8e0');
      return null;
    }
    case 'kulfi': {
      p.rect(x + 4, base - 26, 36, 18, '#e8dcc0');
      p.rect(x + 4, base - 26, 36, 3, '#c0392b');
      p.circ(x + 10, base - 4, 4, '#3a3a3a'); p.circ(x + 34, base - 4, 4, '#3a3a3a');
      p.rect(x + 12, base - 34, 6, 8, '#c9c9c9'); p.rect(x + 22, base - 34, 6, 8, '#c9c9c9');
      drawText(p, 'KULFI', x + 12, base - 20, '#c0392b', { small: true });
      return null;
    }
  }
  return null;
}

function paintBench(p: P, x: number, accent: Color) {
  const base = PLATFORM_TOP + 6;
  const seat = mix(accent, '#f6c08a', 0.35);
  const seatS = shade(seat, -0.18);
  for (let i = 0; i < 4; i++) {
    const sx = x + i * 13;
    p.rect(sx, base - 26, 12, 13, seat);
    p.rect(sx, base - 26, 12, 2, shade(seat, 0.15));
    p.rect(sx + 10, base - 26, 2, 13, seatS);
    p.rect(sx - 1, base - 13, 14, 4, seat);
    p.rect(sx - 1, base - 10, 14, 1, seatS);
  }
  p.rect(x + 2, base - 9, 2, 9, '#3a3a40');
  p.rect(x + 46, base - 9, 2, 9, '#3a3a40');
  p.rect(x, base - 1, 52, 1, '#3a3a40');
}

function paintClock(p: P, x: number, pal: StylePalette) {
  const y = 128;
  p.vl(x, 112, y - 10, '#3a3a40');
  p.rect(x - 9, y - 10, 19, 22, '#4a5058');
  p.rect(x - 8, y - 9, 17, 20, '#5d646d');
  p.circ(x, y + 1, 7, '#f4f2ea');
  p.circ(x, y + 1, 7, '#f4f2ea');
  p.vl(x, y - 4, y + 1, '#2b2b2b');
  p.line(x, y + 1, x - 3, y + 4, '#2b2b2b');
  for (const [dx, dy] of [[0, -6], [6, 1], [0, 7], [-6, 1]]) p.px(x + dx, y + 1 + dy, '#5a5a5a');
}

function paintPlatform(p: P, pal: StylePalette, seed: number, city: CityDef) {
  const top = PLATFORM_TOP;
  // surface
  p.rect(0, top, WORLD_W, 22, pal.platform);
  for (let x = 0; x < WORLD_W; x += 16) p.vl(x, top, top + 13, pal.platformShade);
  p.hl(0, WORLD_W, top + 6, mix(pal.platform, pal.platformShade, 0.5));
  p.hl(0, WORLD_W, top, pal.platformLight);
  // tactile yellow line
  p.rect(0, top + 14, WORLD_W, 3, '#e8b83a');
  for (let x = 0; x < WORLD_W; x += 3) p.px(x, top + 15, '#f6d36a');
  p.rect(0, top + 17, WORLD_W, 5, pal.platformLight);
  // edge & face
  p.rect(0, top + 22, WORLD_W, 3, '#efe9dc');
  p.rect(0, top + 25, WORLD_W, 14, '#4b4a55');
  p.rect(0, top + 25, WORLD_W, 2, '#3a3944');
  for (let x = 6; x < WORLD_W; x += 40) { p.rect(x, top + 29, 2, 2, '#6a6974'); }
  // platform number board
  p.rect(560, top + 27, 14, 10, '#f2ead8'); drawText(p, '1', 565, top + 29, '#2b2b2b', { small: true });
  // track pit (visible track, like the reference)
  const pit = top + 39;
  p.dither(0, pit, WORLD_W, 50, '#3b3742', '#46424e', 0.35);
  const r = rng(seed + 3);
  for (let i = 0; i < 400; i++) p.px(r.int(0, WORLD_W), r.int(pit, pit + 50), r.chance(0.5) ? '#5a5560' : '#2c2934');
  for (let x = 4; x < WORLD_W; x += 22) p.rect(x, pit + 10, 12, 30, '#4f3f36');
  for (let x = 4; x < WORLD_W; x += 22) p.rect(x, pit + 10, 12, 2, '#6a5448');
  for (const ry of [pit + 14, pit + 34]) { p.rect(0, ry, WORLD_W, 3, '#8f939c'); p.hl(0, WORLD_W, ry, '#d6dae0'); }
  // ladder & cable boxes
  p.rect(150, pit + 2, 2, 30, '#3f7a66'); p.rect(160, pit + 2, 2, 30, '#3f7a66');
  for (let y = pit + 5; y < pit + 32; y += 6) p.hl(150, 161, y, '#3f7a66');
  // lower area: gravel + arrival track (seen when the camera pulls back)
  const low = pit + 50;
  p.dither(0, low, WORLD_W, WORLD_H - low, '#57525c', '#625d68', 0.4);
  for (let i = 0; i < 500; i++) p.px(r.int(0, WORLD_W), r.int(low, WORLD_H), r.chance(0.5) ? '#77727c' : '#433f48');
  for (let x = 0; x < WORLD_W; x += 14) p.rect(x, TRAIN_RAIL_Y - 2, 10, 8, '#4f3f36');
  for (const ry of [TRAIN_RAIL_Y - 4, TRAIN_RAIL_Y + 4]) { p.rect(0, ry, WORLD_W, 2, '#8f939c'); p.hl(0, WORLD_W, ry, '#d6dae0'); }
  // a little grass in the gaps
  for (let i = 0; i < 60; i++) { const x = r.int(0, WORLD_W), y = r.int(low, low + 8); p.vl(x, y, y + 2, '#5f8a44'); }
}
