import Phaser from 'phaser';
import { biomeLayers } from '../../art/biomes';
import { SKIES } from '../../art/palette';
import { trainCanvas, smokePuff } from '../../art/train';
import { P, mix } from '../../art/pixel';
import { landmarkCanvas } from '../../art/landmarks';
import { tex, makeAmbient, Ambient } from '../util';
import { RAIL_Y } from '../../art/biomes';
import { audio } from '../../audio/audio';

// Title screen: a train crossing Punjab at sunset, Minar-e-Pakistan on the horizon.
export class MenuScene extends Phaser.Scene {
  layers: Phaser.GameObjects.TileSprite[] = [];
  train!: Phaser.GameObjects.Image;
  ambient?: Ambient;
  constructor() { super('menu'); }

  create() {
    const sky = SKIES.sunset;
    const p = new P(480, 270);
    p.vgrad(0, 0, 480, 210, sky.stops);
    p.rect(0, 210, 480, 60, sky.horizon);
    p.glow(350, 150, 40, mix(sky.sun!, sky.stops[3], 0.3), 0.4);
    p.circ(350, 150, 16, sky.sun!);
    this.add.image(0, 0, tex(this, 'menusky', p.canvas)).setOrigin(0).setDepth(0);
    this.ambient = makeAmbient(this, { w: 480, h: 270, sky, weather: 'clear', particles: 'petals', depthBack: 0.5, depthFront: 20, cloudY: [20, 110], groundY: 260, seed: 7, night: false });
    const L = biomeLayers('mustard', 'sunset', 'clear', sky);
    const lm = new P(60, 110); lm.blit(landmarkCanvas('minar-pakistan'), 5, 6);
    lm.ctx.globalAlpha = 0.45; lm.ctx.globalCompositeOperation = 'source-atop'; lm.rect(0, 0, 60, 110, sky.far); lm.ctx.globalAlpha = 1; lm.ctx.globalCompositeOperation = 'source-over';
    this.add.image(400, 180, tex(this, 'menulm', lm.canvas)).setOrigin(0.5, 1).setDepth(0.8);
    for (const [k, cv, d, f] of [['far', L.far, 1, 0.08], ['mid', L.mid, 2, 0.3], ['ground', L.ground, 4, 1], ['fore', L.fore, 15, 1.7]] as const) {
      const ts = this.add.tileSprite(0, 0, 480, 270, tex(this, 'menu:' + k, cv)).setOrigin(0).setDepth(d);
      ts.setData('f', f);
      if (k === 'fore') ts.setAlpha(0.85);
      this.layers.push(ts);
    }
    this.train = this.add.image(150, RAIL_Y + 8, tex(this, 'train:green:4:false', trainCanvas('green', 4, false))).setOrigin(0.5, 1).setDepth(10);
    this.cameras.main.fadeIn(900);
    audio.setAmbience('menu');
    this.events.once('shutdown', () => { this.ambient?.destroy(); this.layers = []; });
  }

  update(t: number, dtMs: number) {
    const dt = dtMs / 1000;
    this.ambient?.update(dt);
    for (const l of this.layers) l.tilePositionX += 55 * dt * (l.getData('f') as number);
    this.train.x = 170 + Math.sin(t / 4000) * 30;
    this.train.y = RAIL_Y + 8 + (Math.floor(t / 90) % 7 === 0 ? 1 : 0);
    if (Math.random() < 0.15) {
      const s = this.add.image(this.train.x + this.train.width / 2 - 58, this.train.y - 30, tex(this, 'smoke:5', smokePuff('#a8a8b0', 3))).setDepth(10.5).setAlpha(0.5);
      this.tweens.add({ targets: s, x: s.x - 50, y: s.y - 20, alpha: 0, scale: 2.4, duration: 1400, onComplete: () => s.destroy() });
    }
  }
}
