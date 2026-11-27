import Phaser from 'phaser';
import { P, rng } from '../art/pixel';
import { cloudCanvas, birdFrames } from '../art/scenery';
import type { SkyDef } from '../art/palette';
import type { Particle, Weather } from '../data/types';

/** Register a canvas as a texture once. */
export function tex(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
  return key;
}

/** Register a horizontal strip as a frame-indexed texture. */
export function sheet(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement, fw: number, fh: number) {
  if (!scene.textures.exists(key)) {
    const t = scene.textures.addCanvas(key, canvas)!;
    const n = Math.floor(canvas.width / fw);
    for (let i = 0; i < n; i++) t.add(i, 0, i * fw, 0, fw, fh);
  }
  return key;
}

function dot(scene: Phaser.Scene, key: string, w: number, h: number, c: string, shape: 'rect' | 'petal' | 'leaf' | 'flake' = 'rect') {
  if (scene.textures.exists(key)) return key;
  const p = new P(w, h);
  if (shape === 'petal') { p.rect(1, 0, 2, 1, c); p.rect(0, 1, 3, 1, c); p.px(1, 2, c); }
  else if (shape === 'leaf') { p.rect(0, 1, 3, 1, c); p.px(1, 0, c); p.px(2, 2, c); }
  else if (shape === 'flake') { p.px(1, 0, c); p.rect(0, 1, 3, 1, c); p.px(1, 2, c); }
  else p.rect(0, 0, w, h, c);
  scene.textures.addCanvas(key, p.canvas);
  return key;
}

export interface Ambient { update(dt: number): void; destroy(): void }

/** Clouds, birds, weather and particles for an outdoor scene. */
export function makeAmbient(scene: Phaser.Scene, opts: {
  w: number; h: number; sky: SkyDef; weather: Weather; particles: Particle; depthBack: number; depthFront: number; cloudY: [number, number]; groundY: number; seed: number; night: boolean;
}): Ambient {
  const r = rng(opts.seed);
  const objs: Phaser.GameObjects.GameObject[] = [];
  const clouds: { img: Phaser.GameObjects.Image; v: number }[] = [];
  const nClouds = opts.weather === 'clear' ? 3 : opts.weather === 'clouds' || opts.weather === 'rain' ? 7 : 4;
  for (let i = 0; i < nClouds; i++) {
    const cw = r.int(40, 90);
    const key = tex(scene, `cloud:${i}:${cw}:${opts.sky.cloud}`, cloudCanvas(opts.seed + i, cw, opts.sky.cloud, opts.sky.cloudShade));
    const img = scene.add.image(r.int(0, opts.w), r.int(opts.cloudY[0], opts.cloudY[1]), key).setDepth(opts.depthBack).setAlpha(opts.night ? 0.5 : 0.95);
    clouds.push({ img, v: r.range(2, 6) });
    objs.push(img);
  }
  // birds
  const birdKey = 'bird0:' + (opts.night ? 'n' : 'd');
  const fr = birdFrames(opts.night ? '#1a1a2a' : '#3a3040');
  tex(scene, birdKey, fr[0]);
  tex(scene, birdKey + 'b', fr[1]);
  const birds: { img: Phaser.GameObjects.Image; vx: number; vy: number; t: number }[] = [];
  let birdTimer = 3;

  // particles
  type Part = { img: Phaser.GameObjects.Image; vx: number; vy: number; sway: number; ph: number; life: number };
  const parts: Part[] = [];
  const spawnList: { key: string; n: number; vx: [number, number]; vy: [number, number]; sway: number; alpha?: number; blend?: boolean }[] = [];
  const w = opts.weather, pk = opts.particles;
  if (w === 'rain') spawnList.push({ key: dot(scene, 'p-rain', 1, 5, '#c8d6ec'), n: 110, vx: [-30, -20], vy: [260, 320], sway: 0, alpha: 0.6 });
  if (w === 'snow') spawnList.push({ key: dot(scene, 'p-snow', 3, 3, '#ffffff', 'flake'), n: 70, vx: [-8, 8], vy: [14, 26], sway: 10 });
  if (w === 'dust') spawnList.push({ key: dot(scene, 'p-dust', 1, 1, '#f0d8a8'), n: 50, vx: [20, 50], vy: [-4, 6], sway: 4, alpha: 0.7 });
  if (pk === 'petals' || pk === 'blossom') spawnList.push({ key: dot(scene, 'p-petal-' + pk, 3, 3, pk === 'blossom' ? '#f08ab8' : '#f2c84a', 'petal'), n: 26, vx: [-18, -6], vy: [10, 22], sway: 14 });
  if (pk === 'leaves') spawnList.push({ key: dot(scene, 'p-leaf', 3, 3, '#c98a3a', 'leaf'), n: 14, vx: [-20, -8], vy: [12, 22], sway: 16 });
  if (pk === 'cotton') spawnList.push({ key: dot(scene, 'p-cotton', 2, 2, '#ffffff'), n: 22, vx: [6, 18], vy: [-3, 6], sway: 8 });
  if (pk === 'pollen') spawnList.push({ key: dot(scene, 'p-pollen', 1, 1, '#fff2a0'), n: 24, vx: [-6, 6], vy: [-6, 4], sway: 6, alpha: 0.8 });
  if (pk === 'dust' && w !== 'dust') spawnList.push({ key: dot(scene, 'p-dust2', 1, 1, '#f0d8a8'), n: 24, vx: [10, 30], vy: [-3, 3], sway: 4, alpha: 0.6 });
  if (pk === 'fireflies' || (opts.night && pk !== 'none')) spawnList.push({ key: dot(scene, 'p-fly', 1, 1, '#fff7a0'), n: 18, vx: [-5, 5], vy: [-5, 5], sway: 10, blend: true });
  for (const s of spawnList)
    for (let i = 0; i < s.n; i++) {
      const img = scene.add.image(r.range(0, opts.w), r.range(0, opts.groundY), s.key).setDepth(opts.depthFront).setAlpha(s.alpha ?? 1);
      if (s.blend) img.setBlendMode(Phaser.BlendModes.ADD);
      parts.push({ img, vx: r.range(s.vx[0], s.vx[1]), vy: r.range(s.vy[0], s.vy[1]), sway: s.sway, ph: r.range(0, 6.28), life: 0 });
      objs.push(img);
    }
  // fog bands
  const fogs: { img: Phaser.GameObjects.Image; v: number }[] = [];
  if (w === 'fog') {
    for (let i = 0; i < 4; i++) {
      const fw = 260, fh = 34;
      const p = new P(fw, fh);
      p.ctx.save();
      p.ctx.scale(fw / fh, 1);
      const g = p.ctx.createRadialGradient(fh / 2, fh / 2, 0, fh / 2, fh / 2, fh / 2);
      g.addColorStop(0, 'rgba(238,241,244,0.7)');
      g.addColorStop(1, 'rgba(238,241,244,0)');
      p.ctx.fillStyle = g;
      p.ctx.fillRect(0, 0, fh, fh);
      p.ctx.restore();
      const key = tex(scene, 'fog' + i, p.canvas);
      const img = scene.add.image(r.range(0, opts.w), opts.groundY - 40 - i * 26, key).setDepth(i % 2 ? opts.depthFront : opts.depthBack + 1).setAlpha(0.55);
      fogs.push({ img, v: r.range(4, 9) });
      objs.push(img);
    }
  }

  let dead = false;
  return {
    update(dt: number) {
      if (dead || !scene.sys.isActive()) return;
      for (const c of clouds) { c.img.x += c.v * dt; if (c.img.x - c.img.width / 2 > opts.w) c.img.x = -c.img.width / 2; }
      for (const f of fogs) { f.img.x += f.v * dt; if (f.img.x - 130 > opts.w) f.img.x = -130; }
      for (const p of parts) {
        p.ph += dt * 2;
        p.img.x += (p.vx + Math.sin(p.ph) * p.sway) * dt;
        p.img.y += p.vy * dt;
        if (p.img.y > opts.groundY + 20 || p.img.x < -10 || p.img.x > opts.w + 10 || p.img.y < -10) {
          p.img.y = p.vy > 30 ? r.range(-40, 0) : r.range(0, opts.groundY);
          p.img.x = p.vx < 0 ? r.range(opts.w * 0.2, opts.w + 10) : r.range(-10, opts.w * 0.8);
        }
      }
      birdTimer -= dt;
      if (birdTimer < 0 && !opts.night && w !== 'rain') {
        birdTimer = r.range(7, 15);
        const n = r.int(3, 6), y0 = r.range(20, opts.cloudY[1]);
        for (let i = 0; i < n; i++) {
          const img = scene.add.image(-10 - i * 9, y0 + (i % 2) * 5 + Math.abs(i - n / 2) * 3, birdKey).setDepth(opts.depthBack + 0.5);
          birds.push({ img, vx: r.range(32, 42), vy: r.range(-3, 2), t: i * 0.1 });
        }
      }
      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i];
        if (!b.img.scene) { birds.splice(i, 1); continue; }
        b.t += dt; b.img.x += b.vx * dt; b.img.y += b.vy * dt;
        b.img.setTexture(Math.floor(b.t * 5) % 2 ? birdKey + 'b' : birdKey);
        if (b.img.x > opts.w + 20) { b.img.destroy(); birds.splice(i, 1); }
      }
    },
    destroy() {
      dead = true;
      objs.forEach((o) => o.destroy());
      birds.forEach((b) => b.img.destroy());
      birds.length = 0; parts.length = 0; clouds.length = 0; fogs.length = 0;
    },
  };
}
