import Phaser from 'phaser';
import { CITY } from '../../data/cities';
import { findRoute, orientedBiomes, orientedSights } from '../../data/routes';
import type { Biome, Sight, TimeOfDay, Weather, RouteDef } from '../../data/types';
import { biomeLayers, RAIL_Y, biomeLabel, TILE_W } from '../../art/biomes';
import { SKIES, weatherSky, SkyDef } from '../../art/palette';
import { buildStation } from '../../art/station';
import { trainCanvas, smokePuff } from '../../art/train';
import { hazedLandmark, LANDMARKS } from '../../art/landmarks';
import { P, mix } from '../../art/pixel';
import { tex, makeAmbient, Ambient } from '../util';
import { bus } from '../bus';
import { audio } from '../../audio/audio';
import { store } from '../../state/store';

const W = 480, H = 270;
const FACT = { far: 0.08, mid: 0.3, ground: 1, fore: 1.7 };

interface Seg { biome: Biome; start: number; end: number; tod: TimeOfDay }
interface LayerSet { far: Phaser.GameObjects.TileSprite; mid: Phaser.GameObjects.TileSprite; ground: Phaser.GameObjects.TileSprite; fore: Phaser.GameObjects.TileSprite; biome: Biome }
interface Mover { obj: Phaser.GameObjects.Image; f: number; x0: number; d0: number }

export class TravelScene extends Phaser.Scene {
  path: string[] = [];
  segs: Seg[] = [];
  sights: (Sight & { done?: boolean; hopIndex: number })[] = [];
  total = 1; // distance units
  dist = 0;
  speed = 0;
  maxSpeed = 150;
  fast = false;
  phase: 'depart' | 'run' | 'arrive' | 'done' = 'depart';
  sets: LayerSet[] = [];
  curSeg = -1;
  movers: Mover[] = [];
  train!: Phaser.GameObjects.Image;
  trainX = 150;
  skyA!: Phaser.GameObjects.Image;
  skyB!: Phaser.GameObjects.Image;
  weather: Weather = 'clear';
  ambient?: Ambient;
  dark!: Phaser.GameObjects.Rectangle;
  destStation?: Phaser.GameObjects.Image;
  stopDist = 0;
  hopMarks: number[] = [];
  lastHop = 0;
  progT = 0;
  showcased = false;

  constructor() { super('travel'); }

  init(data: { path: string[] }) {
    this.path = data.path;
    this.dist = 0; this.speed = 0; this.fast = false; this.phase = 'depart';
    this.sets = []; this.curSeg = -1; this.movers = []; this.sights = []; this.segs = []; this.hopMarks = []; this.lastHop = 0; this.showcased = false;
  }

  create() {
    const from = this.path[0], to = this.path[this.path.length - 1];
    const dest = CITY[to], origin = CITY[from];
    this.weather = dest.scene.weather[0] === 'snow' ? 'clear' : dest.scene.weather[0];
    const hops = this.path.length - 1;
    const seconds = Math.min(38, 20 + (hops - 1) * 5);
    this.total = seconds * this.maxSpeed;
    // build biome segments across hops
    const routes: RouteDef[] = [];
    for (let i = 0; i < hops; i++) { const r = findRoute(this.path[i], this.path[i + 1]); if (r) routes.push(r); }
    const hopLen = this.total / Math.max(1, routes.length);
    routes.forEach((r, i) => {
      const bs = orientedBiomes(r, this.path[i]);
      const segLen = hopLen / bs.length;
      bs.forEach((b, j) => {
        const start = i * hopLen + j * segLen;
        const mid = (start + segLen / 2) / this.total;
        this.segs.push({ biome: b, start, end: start + segLen, tod: mid < 0.5 ? origin.scene.tod : dest.scene.tod });
      });
      for (const s of orientedSights(r, this.path[i])) this.sights.push({ ...s, at: (i * hopLen + s.at * hopLen) / this.total, hopIndex: i });
      if (i > 0) this.hopMarks.push(i * hopLen);
    });
    if (!this.segs.length) this.segs.push({ biome: 'punjab-fields', start: 0, end: this.total, tod: dest.scene.tod });

    // skies (origin tod fading into destination tod)
    const skyCanvas = (tod: TimeOfDay) => {
      const sky = weatherSky(SKIES[tod], this.weather);
      const p = new P(W, H);
      p.vgrad(0, 0, W, 210, sky.stops);
      p.rect(0, 210, W, 60, sky.horizon);
      if (sky.sun) { p.glow(380, tod === 'sunset' || tod === 'sunrise' ? 150 : 50, 26, mix(sky.sun, sky.stops[3], 0.3), 0.35); p.circ(380, tod === 'sunset' || tod === 'sunrise' ? 150 : 50, 10, sky.sun); }
      if (sky.moon) { for (let i = 0; i < 90; i++) p.px((i * 97) % W, (i * 53) % 160, '#b9c0ee'); p.circ(400, 44, 8, '#f6efd2'); p.circ(403, 41, 7, sky.stops[1]); }
      return p.canvas;
    };
    this.skyA = this.add.image(0, 0, tex(this, `tsky:${origin.scene.tod}:${this.weather}`, skyCanvas(origin.scene.tod))).setOrigin(0).setDepth(0);
    this.skyB = this.add.image(0, 0, tex(this, `tsky:${dest.scene.tod}:${this.weather}`, skyCanvas(dest.scene.tod))).setOrigin(0).setDepth(0.1).setAlpha(0);
    const skyDef = weatherSky(SKIES[dest.scene.tod], this.weather);
    this.ambient = makeAmbient(this, { w: W, h: H, sky: skyDef, weather: this.weather, particles: 'none', depthBack: 0.5, depthFront: 20, cloudY: [10, 80], groundY: 260, seed: 42 + to.length, night: dest.scene.tod === 'night' });
    audio.setRain(this.weather === 'rain');

    // train
    const r0 = routes[0];
    const night = origin.scene.tod === 'night' || dest.scene.tod === 'night';
    const tk = tex(this, `train:${r0?.train.livery ?? 'green'}:${r0?.train.cars ?? 3}:${night}`, trainCanvas(r0?.train.livery ?? 'green', r0?.train.cars ?? 3, night));
    this.train = this.add.image(this.trainX, RAIL_Y + 8, tk).setOrigin(0.5, 1).setDepth(10);
    this.trainX = W / 2 - 20;
    this.train.x = this.trainX;

    this.dark = this.add.rectangle(0, 0, W, H, 0x0a0812, 0).setOrigin(0).setDepth(30);

    // origin station sliding away at the start
    const oArt = buildStation(origin, origin.scene.tod, origin.scene.weather[0]);
    const ok = tex(this, `st:${from}:${origin.scene.weather[0]}:station`, oArt.station);
    const os = this.add.image(0, 0, ok).setOrigin(0, 0).setDepth(6).setCrop(80, 0, 480, 214);
    os.y = -4;
    this.movers.push({ obj: os, f: FACT.ground, x0: -80 + 40, d0: 0 });
    const plat = this.add.rectangle(0, 198, 480, 10, 0xc9bfb0).setOrigin(0).setDepth(5.9);
    this.movers.push({ obj: plat as unknown as Phaser.GameObjects.Image, f: FACT.ground, x0: 40, d0: 0 });

    this.enterSeg(0, true);

    // camera: start close on the locomotive, pull out wide
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    const reduced = store.get().settings.reducedMotion;
    if (!reduced) {
      cam.setZoom(1.7).centerOn(this.train.x + this.train.width / 2 - 30, RAIL_Y - 20);
      this.time.delayedCall(800, () => { cam.zoomTo(1, 3600, 'Sine.easeInOut'); cam.pan(W / 2, H / 2, 3600, 'Sine.easeInOut'); });
    }
    cam.fadeIn(700);
    audio.setAmbience('travel');
    bus.emit('travel:caption', { text: `Departing ${origin.name}`, sub: routes.length > 1 ? `Express via ${this.path.slice(1, -1).map((c) => CITY[c].name).join(', ')}` : `${r0?.train.name ?? ''} · ${r0?.km ?? ''} km to ${dest.name}` });
    this.events.once('shutdown', () => { this.ambient?.destroy(); audio.setRain(false); });
  }

  setFast(v: boolean) { this.fast = v; }

  enterSeg(i: number, instant = false) {
    if (i === this.curSeg || i >= this.segs.length) return;
    this.curSeg = i;
    const seg = this.segs[i];
    const sky = weatherSky(SKIES[seg.tod], this.weather);
    const L = biomeLayers(seg.biome, seg.tod, this.weather, sky);
    const key = `${seg.biome}:${seg.tod}:${this.weather}`;
    const mk = (name: keyof typeof FACT, canvas: HTMLCanvasElement, depth: number) =>
      this.add.tileSprite(0, 0, W, H, tex(this, `bl:${name}:${key}`, canvas)).setOrigin(0).setDepth(depth).setAlpha(instant ? 1 : 0);
    const set: LayerSet = { biome: seg.biome, far: mk('far', L.far, 1), mid: mk('mid', L.mid, 2), ground: mk('ground', L.ground, 4), fore: mk('fore', L.fore, 15) };
    set.fore.setAlpha(instant ? 0.9 : 0);
    this.positionSet(set);
    const old = this.sets.slice();
    this.sets.push(set);
    if (!instant) {
      this.tweens.add({ targets: [set.far, set.mid, set.ground], alpha: 1, duration: 1400 });
      this.tweens.add({ targets: set.fore, alpha: 0.9, duration: 1400 });
      this.tweens.add({ targets: old.flatMap((s) => [s.far, s.mid, s.ground, s.fore]), alpha: 0, duration: 1400, delay: 200, onComplete: () => { old.forEach((s) => { s.far.destroy(); s.mid.destroy(); s.ground.destroy(); s.fore.destroy(); }); this.sets = this.sets.filter((x) => !old.includes(x)); } });
      bus.emit('travel:caption', { text: biomeLabel(seg.biome) });
    }
  }
  positionSet(s: LayerSet) {
    s.far.tilePositionX = (this.dist * FACT.far) % TILE_W;
    s.mid.tilePositionX = (this.dist * FACT.mid) % TILE_W;
    s.ground.tilePositionX = (this.dist * FACT.ground) % TILE_W;
    s.fore.tilePositionX = (this.dist * FACT.fore) % TILE_W;
  }

  spawnSight(s: Sight) {
    bus.emit('travel:caption', { text: s.label });
    if (s.landmark && LANDMARKS[s.landmark]) {
      const def = LANDMARKS[s.landmark];
      const sky = weatherSky(SKIES[this.segs[this.curSeg].tod], this.weather);
      const img = this.add.image(0, 198, tex(this, `lmh:${s.landmark}:${sky.horizon}`, hazedLandmark(s.landmark, sky.horizon, 0.25))).setOrigin(0, 1).setDepth(1.5);
      this.movers.push({ obj: img, f: FACT.mid, x0: W + 10, d0: this.dist });
      void def;
      if (!this.showcased && !store.get().settings.reducedMotion) {
        this.showcased = true;
        const cam = this.cameras.main;
        this.time.delayedCall(1500, () => { cam.zoomTo(1.25, 2200, 'Sine.easeInOut'); cam.pan(W / 2 + 60, H / 2 - 20, 2200, 'Sine.easeInOut'); });
        this.time.delayedCall(6000, () => { cam.zoomTo(1, 2400, 'Sine.easeInOut'); cam.pan(W / 2, H / 2, 2400, 'Sine.easeInOut'); });
      }
    }
    if (s.piece === 'bridge') {
      const bw = 420;
      const water = new P(bw, 70);
      water.rect(0, 0, bw, 70, '#5f8fa6');
      for (let i = 0; i < 160; i++) water.hl((i * 53) % bw, ((i * 53) % bw) + 4, (i * 29) % 70, '#8fbccc');
      for (let x = 30; x < bw; x += 70) water.rect(x, 18, 10, 52, '#8a8478');
      water.rect(0, 18, bw, 6, '#6a6a70');
      const wk = tex(this, 'bridge-water', water.canvas);
      const wimg = this.add.image(0, RAIL_Y - 2, wk).setOrigin(0, 0).setDepth(5);
      const truss = new P(bw, 50);
      for (let x = 0; x < bw; x += 70) { truss.line(x, 49, x + 35, 4, '#3f4450'); truss.line(x + 35, 4, x + 70, 49, '#3f4450'); truss.vl(x + 35, 4, 49, '#3f4450'); }
      truss.hl(0, bw, 4, '#3f4450'); truss.hl(0, bw, 5, '#5a606c'); truss.hl(0, bw, 49, '#3f4450');
      const tk2 = tex(this, 'bridge-truss', truss.canvas);
      const timg = this.add.image(0, RAIL_Y + 2, tk2).setOrigin(0, 1).setDepth(11).setAlpha(0.95);
      this.movers.push({ obj: wimg, f: FACT.ground, x0: W + 20, d0: this.dist }, { obj: timg, f: FACT.ground, x0: W + 20, d0: this.dist });
    }
    if (s.piece === 'tunnel') {
      const hillP = new P(200, 190);
      hillP.poly([[0, 190], [30, 40], [90, 0], [150, 30], [200, 190]], '#7a6a58');
      hillP.poly([[90, 0], [110, 190], [60, 190]], '#6a5a4a');
      hillP.rect(70, 120, 60, 70, '#a39a88');
      hillP.rect(78, 128, 44, 62, '#1a1820');
      const hk = tex(this, 'tunnel-hill', hillP.canvas);
      const himg = this.add.image(0, RAIL_Y + 12, hk).setOrigin(0, 1).setDepth(12);
      this.movers.push({ obj: himg, f: FACT.ground, x0: W + 20, d0: this.dist });
      const enterAt = this.dist + (W + 20 + 80 - this.trainX) / FACT.ground;
      const watch = this.time.addEvent({ delay: 50, loop: true, callback: () => {
        if (this.dist >= enterAt) {
          watch.remove();
          this.tweens.add({ targets: this.dark, fillAlpha: 0.85, duration: 500, yoyo: true, hold: 1600 });
        }
      } });
    }
  }

  update(_t: number, dtMs: number) {
    const dt = Math.min(0.05, dtMs / 1000);
    this.ambient?.update(dt);
    const mult = this.fast ? 4 : 1;
    const remaining = this.total - this.dist;
    if (this.phase === 'depart') {
      this.speed = Math.min(this.maxSpeed, this.speed + 45 * dt * mult);
      if (this.speed >= this.maxSpeed) this.phase = 'run';
    }
    const brakeDist = Math.min(700, this.total * 0.18);
    if (remaining < 620 && !this.destStation) this.spawnDestination();
    if ((this.phase === 'run' || this.phase === 'depart') && remaining < brakeDist) this.phase = 'arrive';
    if (this.phase === 'arrive') {
      // ease to a stop exactly at total
      this.speed = Math.max(14, this.maxSpeed * Math.sqrt(Math.max(0, remaining) / brakeDist));
      if (remaining <= 1) { this.dist = this.total; this.speed = 0; this.finish(); }
    }
    if (this.phase !== 'done') this.dist = Math.min(this.total, this.dist + this.speed * dt * mult);

    // segments
    const si = this.segs.findIndex((s) => this.dist >= s.start && this.dist < s.end);
    if (si >= 0 && si !== this.curSeg) this.enterSeg(si);
    for (const s of this.sets) this.positionSet(s);
    // sky crossfade
    this.skyB.setAlpha(Phaser.Math.Clamp((this.dist / this.total - 0.35) / 0.3, 0, 1));
    // movers
    for (let i = this.movers.length - 1; i >= 0; i--) {
      const m = this.movers[i];
      m.obj.x = m.x0 - (this.dist - m.d0) * m.f;
      if (m.obj.x + (m.obj.width || 500) < -40 && m.obj !== this.destStation) { m.obj.destroy(); this.movers.splice(i, 1); }
    }
    // sights
    const frac = this.dist / this.total;
    for (const s of this.sights) if (!s.done && frac >= s.at) { s.done = true; this.spawnSight(s); }
    // passing intermediate stations
    if (this.lastHop < this.hopMarks.length && this.dist >= this.hopMarks[this.lastHop]) {
      const city = CITY[this.path[this.lastHop + 1]];
      bus.emit('travel:caption', { text: `Passing through ${city.name}`, sub: city.caption });
      this.lastHop++;
    }
    // train bob & smoke
    this.train.y = RAIL_Y + 8 + (this.speed > 20 && Math.floor(this.time.now / 90) % 7 === 0 ? 1 : 0);
    if (this.speed > 5 && Math.random() < 0.18 * mult) {
      const key = tex(this, 'smoke:5', smokePuff('#a8a8b0', 3));
      const s = this.add.image(this.train.x + this.train.width / 2 - 58, this.train.y - 30, key).setDepth(10.5).setAlpha(0.55);
      this.tweens.add({ targets: s, x: s.x - 40 - this.speed * 0.3, y: s.y - 22, alpha: 0, scale: 2.4, duration: 1300, onComplete: () => s.destroy() });
    }
    this.progT += dt;
    if (this.progT > 0.2) {
      this.progT = 0;
      const hop = Math.min(this.path.length - 2, Math.floor(frac * (this.path.length - 1)));
      bus.emit('travel:progress', { t: frac, from: this.path[hop], to: this.path[hop + 1] });
    }
  }

  spawnDestination() {
    const to = this.path[this.path.length - 1];
    const dest = CITY[to];
    const w = dest.scene.weather[0];
    const art = buildStation(dest, dest.scene.tod, w);
    const k = tex(this, `st:${to}:${w}:station`, art.station);
    const img = this.add.image(0, -4, k).setOrigin(0, 0).setDepth(6).setCrop(80, 0, 480, 214);
    this.destStation = img;
    // stops so the station sits centred behind the train
    const remaining = this.total - this.dist;
    this.movers.push({ obj: img, f: FACT.ground, x0: -80 + remaining, d0: this.dist });
    const plat = this.add.rectangle(0, 198, 480, 10, 0xc9bfb0).setOrigin(0).setDepth(5.9);
    this.movers.push({ obj: plat as unknown as Phaser.GameObjects.Image, f: FACT.ground, x0: remaining, d0: this.dist });
    bus.emit('travel:caption', { text: `Arriving at ${dest.name}`, sub: dest.urdu });
  }

  finish() {
    if (this.phase === 'done') return;
    this.phase = 'done';
    const cam = this.cameras.main;
    const to = this.path[this.path.length - 1];
    if (!store.get().settings.reducedMotion) { cam.zoomTo(1.3, 1200, 'Sine.easeInOut'); cam.pan(W / 2, H / 2 - 30, 1200, 'Sine.easeInOut'); }
    this.time.delayedCall(900, () => {
      cam.fadeOut(600);
      cam.once('camerafadeoutcomplete', () => bus.emit('travel:arrived', { cityId: to }));
    });
  }
}
