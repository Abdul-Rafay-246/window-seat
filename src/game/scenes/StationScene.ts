import Phaser from 'phaser';
import { CITY } from '../../data/cities';
import { buildStation, FEET_Y, TRAIN_RAIL_Y, WORLD_W, WORLD_H } from '../../art/station';
import { characterSheet, critterFrames, lookKey, PLAYER_LOOK, ALL_FRAMES, CHAR_W, CHAR_H } from '../../art/characters';
import { trainCanvas, smokePuff } from '../../art/train';
import { ROUTES } from '../../data/routes';
import { tex, sheet, makeAmbient, Ambient } from '../util';
import { bus } from '../bus';
import { audio } from '../../audio/audio';
import { store } from '../../state/store';
import type { Weather } from '../../data/types';
import { P } from '../../art/pixel';

const F = (name: string) => ALL_FRAMES.indexOf(name as never);

export class StationScene extends Phaser.Scene {
  cityId = 'karachi';
  arrive = false;
  weather: Weather = 'clear';
  ambient?: Ambient;
  char!: Phaser.GameObjects.Sprite;
  player!: Phaser.GameObjects.Sprite;
  train!: Phaser.GameObjects.Image;
  critter?: Phaser.GameObjects.Image;
  critterKeys: string[] = [];
  layers: Phaser.GameObjects.Image[] = [];
  targetX: number | null = null;
  pendingTalk = false;
  busy = true;
  idleT = 0;
  idleIdx = 0;
  walkT = 0;
  near = false;
  walkMin = 92;
  walkMax = 548;
  keys!: { left: Phaser.Input.Keyboard.Key; right: Phaser.Input.Keyboard.Key; a: Phaser.Input.Keyboard.Key; d: Phaser.Input.Keyboard.Key; e: Phaser.Input.Keyboard.Key; space: Phaser.Input.Keyboard.Key; enter: Phaser.Input.Keyboard.Key };
  steamPoint: [number, number] | null = null;
  steamT = 0;
  glows: Phaser.GameObjects.Image[] = [];
  inputLocked = false;
  departing = false;
  pshadow?: Phaser.GameObjects.Image;

  constructor() { super('station'); }

  init(data: { cityId: string; arrive?: boolean }) {
    this.cityId = data.cityId;
    this.arrive = !!data.arrive;
    const c = CITY[this.cityId];
    const visits = store.get().save.visited[this.cityId]?.count ?? 0;
    this.weather = c.scene.weather[visits % c.scene.weather.length];
    this.busy = true;
    this.targetX = null;
    this.pendingTalk = false;
    this.near = false;
    this.inputLocked = false;
    this.departing = false;
  }

  create() {
    const c = CITY[this.cityId];
    const tod = c.scene.tod;
    const art = buildStation(c, tod, this.weather);
    const k = `st:${this.cityId}:${this.weather}`;
    const night = tod === 'night';
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.layers = [
      this.add.image(0, 0, tex(this, k + ':sky', art.sky)).setOrigin(0).setDepth(0).setScrollFactor(1),
      this.add.image(0, 0, tex(this, k + ':far', art.far)).setOrigin(0).setDepth(2),
      this.add.image(0, 0, tex(this, k + ':mid', art.mid)).setOrigin(0).setDepth(3),
      this.add.image(0, 0, tex(this, k + ':front', art.front)).setOrigin(0).setDepth(4),
      this.add.image(0, 0, tex(this, k + ':station', art.station)).setOrigin(0).setDepth(5),
    ];
    this.walkMin = art.anchors.walkMin;
    this.walkMax = art.anchors.walkMax;
    this.ambient = makeAmbient(this, { w: WORLD_W, h: WORLD_H, sky: art.skyDef, weather: this.weather, particles: c.scene.particles, depthBack: 1, depthFront: 12, cloudY: [10, 90], groundY: 230, seed: this.cityId.length * 97, night });
    audio.setRain(this.weather === 'rain');

    // lamp glows at night / dusk
    if (night || tod === 'sunset') {
      const g = new P(48, 48); g.softGlow(24, 24, 24, '#ffe6a0', night ? 0.55 : 0.25);
      const gk = tex(this, 'lampglow:' + (night ? 'n' : 's'), g.canvas);
      for (const [x, y] of art.anchors.lamps) {
        const img = this.add.image(x, y + 6, gk).setDepth(6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
        this.glows.push(img);
        this.tweens.add({ targets: img, alpha: { from: 0.55, to: 0.8 }, duration: 1400 + Math.random() * 800, yoyo: true, repeat: -1 });
      }
    }
    this.steamPoint = art.anchors.steam;

    // the waiting character
    const ck = 'char:' + lookKey(c.character.look);
    sheet(this, ck, characterSheet(lookKey(c.character.look), c.character.look), CHAR_W, CHAR_H);
    this.char = this.add.sprite(art.anchors.characterX, FEET_Y, ck, 0).setOrigin(0.5, 1).setDepth(7).setInteractive({ useHandCursor: true, pixelPerfect: false });
    this.char.on('pointerdown', () => this.requestTalk());
    // shadow
    const sh = new P(16, 3); sh.ellipse(8, 1, 7, 1, 'rgba(20,10,30,0.35)');
    const shk = tex(this, 'shadow', sh.canvas);
    this.add.image(this.char.x, FEET_Y, shk).setDepth(6.5);

    // the player
    const pk = 'char:player';
    sheet(this, pk, characterSheet('player', PLAYER_LOOK), CHAR_W, CHAR_H);
    this.player = this.add.sprite(art.anchors.playerX, FEET_Y + 2, pk, 0).setOrigin(0.5, 1).setDepth(8);
    this.pshadow = this.add.image(this.player.x, FEET_Y + 2, shk).setDepth(7.5);

    // critter
    const fr = critterFrames(c.scene.critter);
    this.critterKeys = fr.map((cv, i) => tex(this, `critter:${c.scene.critter}:${i}`, cv));
    this.critter = this.add.image(art.anchors.critter[0], art.anchors.critter[1], this.critterKeys[0]).setOrigin(0.5, 1).setDepth(7);

    // train (on the arrival track, below the platform)
    const firstRoute = ROUTES.find((r) => r.a === this.cityId || r.b === this.cityId);
    const tk = tex(this, `train:${firstRoute?.train.livery ?? 'green'}:${night}`, trainCanvas(firstRoute?.train.livery ?? 'green', 4, night));
    this.train = this.add.image(0, TRAIN_RAIL_Y + 6, tk).setOrigin(0, 1).setDepth(9);
    this.train.x = WORLD_W / 2 - this.train.width / 2;

    // input
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey('LEFT', false), right: kb.addKey('RIGHT', false), a: kb.addKey('A', false), d: kb.addKey('D', false),
      e: kb.addKey('E', false), space: kb.addKey('SPACE', false), enter: kb.addKey('ENTER', false),
    };
    // event-based so even a very quick tap is never missed
    const onTalkKey = () => { if (!this.inputLocked && !this.busy) this.requestTalk(); };
    kb.on('keydown-E', onTalkKey);
    kb.on('keydown-SPACE', onTalkKey);
    kb.on('keydown-ENTER', onTalkKey);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.busy || this.inputLocked || over.includes(this.char)) return;
      if (p.worldY > 150 && p.worldY < 240) { this.targetX = Phaser.Math.Clamp(p.worldX, this.walkMin, this.walkMax); this.pendingTalk = false; }
    });

    const cam = this.cameras.main;
    const reduced = store.get().settings.reducedMotion;
    if (this.arrive && !reduced) {
      cam.setZoom(0.75).centerOn(WORLD_W / 2, WORLD_H / 2);
      cam.fadeIn(600);
      this.player.setAlpha(0);
      this.train.x = -this.train.width - 20;
      audio.setAmbience('travel');
      audio.whistle();
      this.tweens.add({
        targets: this.train, x: WORLD_W / 2 - this.train.width / 2, duration: 3600, ease: 'Cubic.easeOut',
        onUpdate: () => this.puff(),
        onComplete: () => {
          audio.setAmbience('station');
          cam.zoomTo(1, 1900, 'Sine.easeInOut');
          cam.pan(WORLD_W / 2, 135, 1900, 'Sine.easeInOut', false, (_c: Phaser.Cameras.Scene2D.Camera, t: number) => {
            if (t >= 1) this.ready();
          });
          this.time.delayedCall(700, () => { this.tweens.add({ targets: this.player, alpha: 1, duration: 500 }); audio.step(); });
        },
      });
    } else {
      cam.setZoom(1).centerOn(WORLD_W / 2, 135);
      cam.fadeIn(500);
      audio.setAmbience('station');
      this.ready();
    }
    this.events.once('shutdown', () => {
      this.ambient?.destroy(); this.glows = []; audio.setRain(false);
      this.input.off('pointerdown');
      this.input.keyboard?.off('keydown-E'); this.input.keyboard?.off('keydown-SPACE'); this.input.keyboard?.off('keydown-ENTER');
      this.pshadow = undefined;
    });
  }

  ready() {
    this.busy = false;
    bus.emit('station:ready', { cityId: this.cityId });
  }

  requestTalk() {
    if (this.busy || this.inputLocked) return;
    if (Math.abs(this.player.x - this.char.x) < 30) { this.talk(); return; }
    this.targetX = this.char.x + (this.player.x < this.char.x ? -22 : 22);
    this.pendingTalk = true;
  }
  talk() {
    this.pendingTalk = false;
    this.targetX = null;
    this.player.setFlipX(this.player.x > this.char.x);
    this.char.setFlipX(this.player.x < this.char.x);
    this.char.setFrame(F('wave'));
    audio.talk();
    bus.emit('station:talk', { cityId: this.cityId });
  }
  setInputLocked(v: boolean) {
    if (this.departing) return;
    this.inputLocked = v;
    if (this.keys) Object.values(this.keys).forEach((k) => k.reset());
  }

  puff() {
    if (Math.random() > 0.25) return;
    const key = tex(this, 'smoke:6', smokePuff('#9a9aa2', 4));
    const s = this.add.image(this.train.x + this.train.width - 52, this.train.y - 30, key).setDepth(9.5).setAlpha(0.6);
    this.tweens.add({ targets: s, y: s.y - 30, x: s.x - 20, alpha: 0, scale: 2.2, duration: 1600, onComplete: () => s.destroy() });
  }

  /** Board the train and leave. Calls back when the screen has faded out. */
  depart(onDone: () => void) {
    this.departing = true;
    this.busy = true;
    this.inputLocked = true;
    bus.emit('station:near', { near: false });
    const cam = this.cameras.main;
    const doorX = Math.max(this.walkMin, Math.min(this.walkMax, this.train.x + this.train.width / 2));
    this.targetX = doorX;
    const finish = () => {
      this.tweens.add({ targets: this.player, alpha: 0, y: this.player.y + 6, duration: 400 });
      audio.whistle();
      audio.setAmbience('travel');
      if (store.get().settings.reducedMotion) { cam.fadeOut(500); cam.once('camerafadeoutcomplete', () => onDone()); return; }
      cam.zoomTo(0.75, 1500, 'Sine.easeInOut');
      cam.pan(WORLD_W / 2, WORLD_H / 2, 1500, 'Sine.easeInOut');
      this.time.delayedCall(900, () => {
        this.tweens.add({ targets: this.train, x: WORLD_W + 40, duration: 3400, ease: 'Cubic.easeIn', onUpdate: () => this.puff() });
        cam.pan(WORLD_W / 2 + 120, WORLD_H / 2, 3200, 'Sine.easeIn');
        this.time.delayedCall(2400, () => { cam.fadeOut(800); cam.once('camerafadeoutcomplete', () => onDone()); });
      });
    };
    const wait = this.time.addEvent({ delay: 50, loop: true, callback: () => { if (this.targetX === null) { wait.remove(); finish(); } } });
    this.time.delayedCall(4000, () => { if (this.targetX !== null) { this.targetX = null; } });
  }

  update(_t: number, dtMs: number) {
    const dt = dtMs / 1000;
    this.ambient?.update(dt);
    this.pshadow?.setPosition(this.player.x, FEET_Y + 2).setVisible(this.player.alpha > 0.5);
    // character idle animation
    this.idleT += dt;
    if (this.idleT > 0.6 + Math.random() * 0.4) {
      this.idleT = 0;
      const seq = this.near ? ['wave', 'idle', 'breathe', 'idle'] : ['idle', 'breathe', 'idle', 'blink', 'breathe', 'idle'];
      this.idleIdx = (this.idleIdx + 1) % seq.length;
      this.char.setFrame(F(seq[this.idleIdx]));
      if (this.critter && Math.random() < 0.5) this.critter.setTexture(this.critterKeys[Math.random() < 0.5 ? 0 : 1]);
      if (this.critter && Math.random() < 0.12 && !this.busy) {
        const nx = Phaser.Math.Clamp(this.critter.x + Phaser.Math.Between(-30, 30), 120, 530);
        this.critter.setFlipX(nx < this.critter.x);
        this.tweens.add({ targets: this.critter, x: nx, duration: 600 });
      }
    }
    // steam from the chai stall
    if (this.steamPoint) {
      this.steamT += dt;
      if (this.steamT > 0.35) {
        this.steamT = 0;
        const key = tex(this, 'steam', smokePuff('#ffffff', 2));
        const s = this.add.image(this.steamPoint[0] + Math.random() * 3, this.steamPoint[1], key).setDepth(6).setAlpha(0.6);
        this.tweens.add({ targets: s, y: s.y - 20, x: s.x + Phaser.Math.Between(-4, 4), alpha: 0, duration: 1800, onComplete: () => s.destroy() });
      }
    }
    // subtle parallax with the pointer while at rest
    if (!this.busy && this.cameras.main.zoom === 1) {
      const px = (this.input.activePointer.x / this.scale.width - 0.5) || 0;
      this.layers[1].x = -px * 4;
      this.layers[2].x = -px * 2;
    }
    // player movement
    if (this.busy && this.targetX === null) { this.player.setFrame(F('idle')); return; }
    let dir = 0;
    if (!this.inputLocked) {
      if (this.keys.left.isDown || this.keys.a.isDown) { dir = -1; this.targetX = null; this.pendingTalk = false; }
      if (this.keys.right.isDown || this.keys.d.isDown) { dir = 1; this.targetX = null; this.pendingTalk = false; }
    }
    if (this.targetX !== null) {
      const d = this.targetX - this.player.x;
      if (Math.abs(d) < 2) { this.targetX = null; if (this.pendingTalk) this.talk(); }
      else dir = Math.sign(d);
    }
    if (dir) {
      this.player.x = Phaser.Math.Clamp(this.player.x + dir * 62 * dt, this.walkMin, this.walkMax);
      this.player.setFlipX(dir < 0);
      this.walkT += dt;
      const wf = ['walk0', 'walk1', 'walk2', 'walk3'][Math.floor(this.walkT * 8) % 4];
      this.player.setFrame(F(wf));
      if (Math.floor(this.walkT * 4) !== Math.floor((this.walkT - dt) * 4)) audio.step();
    } else {
      this.player.setFrame(F(Math.floor(this.time.now / 700) % 4 === 0 ? 'breathe' : 'idle'));
    }
    const nowNear = Math.abs(this.player.x - this.char.x) < 34;
    if (nowNear !== this.near) { this.near = nowNear; bus.emit('station:near', { near: nowNear }); }
  }
}
