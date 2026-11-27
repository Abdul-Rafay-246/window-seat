import Phaser from 'phaser';
import { store, actions, ownsPostcard } from '../../state/store';
import { ITEM } from '../../data/items';
import { CITY, ACTIVE_CITIES, TOTAL } from '../../data/cities';
import { itemCanvas, wallpaperCanvas, floorCanvas, curtainCanvas } from '../../art/items';
import { biomeLayers } from '../../art/biomes';
import { CITY_BIOME } from '../../data/routes';
import { SKIES } from '../../art/palette';
import { postcardArt } from '../../art/postcard';
import { P, shade } from '../../art/pixel';
import { tex } from '../util';
import { bus } from '../bus';
import { audio } from '../../audio/audio';
import { drawText } from '../../art/font';

const W = 480, H = 270;
const WALL_BOTTOM = 182;
export const ZONES = {
  wall: { x0: 12, x1: 468, y0: 14, y1: 150 },
  table: { x0: 206, x1: 274, y0: 196, y1: 196 },
  floor: { x0: 16, x1: 464, y0: 232, y1: 266 },
};
const WINDOWS: [number, number, number, number][] = [[52, 38, 118, 78], [310, 38, 118, 78]];

export class CabinScene extends Phaser.Scene {
  sprites = new Map<string, Phaser.GameObjects.Image>();
  selected: string | null = null;
  finishKey = '';
  views: Phaser.GameObjects.TileSprite[] = [];
  unsub?: () => void;
  wallImg?: Phaser.GameObjects.Image;
  floorImg?: Phaser.GameObjects.Image;
  curtains: Phaser.GameObjects.Image[] = [];
  board?: Phaser.GameObjects.Image;
  steamT = 0;

  constructor() { super('cabin'); }

  create() {
    this.sprites.clear();
    this.selected = null;
    this.finishKey = '';
    const save = store.get().save;
    const city = CITY[save.currentCity];
    const tod = city.scene.tod;
    const sky = SKIES[tod];

    // view outside the windows (scrolling landscape of the current region)
    const L = biomeLayers(CITY_BIOME[city.id] ?? 'punjab-fields', tod, 'clear', sky);
    const skyP = new P(120, 80); skyP.vgrad(0, 0, 120, 80, sky.stops);
    const sk = tex(this, 'cabsky:' + tod, skyP.canvas);
    for (const [x, y, w, h] of WINDOWS) {
      this.add.image(x, y, sk).setOrigin(0).setDisplaySize(w, h).setDepth(0);
      for (const [name, cv] of [['far', L.far], ['mid', L.mid], ['ground', L.ground]] as const) {
        const ts = this.add.tileSprite(x, y, w, h, tex(this, `cab:${name}:${city.id}:${tod}`, cv)).setOrigin(0).setDepth(1);
        ts.tilePositionY = 128;
        ts.setData('f', name === 'far' ? 0.05 : name === 'mid' ? 0.2 : 0.8);
        this.views.push(ts);
      }
    }

    // ceiling lamp + glow (like the reference interior)
    const lamp = new P(40, 24);
    lamp.vl(20, 0, 6, '#3a2a24'); lamp.dome(20, 16, 12, '#6b4a2f'); lamp.rect(8, 16, 25, 3, '#c9a24a'); lamp.ellipse(20, 19, 9, 3, '#fff1c0');
    this.add.image(W / 2, 0, tex(this, 'cablamp', lamp.canvas)).setOrigin(0.5, 0).setDepth(9);
    const glow = new P(220, 160); glow.softGlow(110, 24, 110, '#ffe2a0', 0.35);
    const gl = this.add.image(W / 2, 0, tex(this, 'cabglow', glow.canvas)).setOrigin(0.5, 0).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: gl, alpha: { from: 0.8, to: 1 }, duration: 2000, yoyo: true, repeat: -1 });

    this.drawFinishes();
    this.drawFixtures();
    this.syncItems();

    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!over.some((o) => o.getData && o.getData('uid'))) this.select(null);
    });
    this.input.on('drag', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image, x: number, y: number) => {
      const def = ITEM[obj.getData('id')];
      const z = ZONES[def.mount];
      obj.x = Phaser.Math.Clamp(Math.round(x), z.x0, z.x1);
      obj.y = Phaser.Math.Clamp(Math.round(y), z.y0, z.y1);
      obj.setDepth(this.depthFor(def.mount, obj.y));
    });
    this.input.on('dragend', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      actions.moveItem(obj.getData('uid'), obj.x, obj.y);
      audio.click();
    });
    this.unsub = store.subscribe(() => { this.drawFinishes(); this.syncItems(); });
    this.events.once('shutdown', () => { this.unsub?.(); this.views = []; this.curtains = []; this.input.off('pointerdown'); this.input.off('drag'); this.input.off('dragend'); this.sprites.clear(); });
    this.cameras.main.fadeIn(500);
    audio.setAmbience('cabin');
  }

  depthFor(mount: string, y: number) {
    return mount === 'wall' ? 4 : mount === 'table' ? 7.5 : 8 + y / 1000;
  }

  drawFinishes() {
    const c = store.get().save.cabin;
    const key = `${c.wallpaper}|${c.floor}|${c.curtain}`;
    if (key === this.finishKey) return;
    this.finishKey = key;
    this.wallImg?.destroy(); this.floorImg?.destroy(); this.curtains.forEach((x) => x.destroy()); this.curtains = [];
    // wall with window holes
    const wall = new P(W, WALL_BOTTOM);
    wall.blit(wallpaperCanvas(c.wallpaper, W, WALL_BOTTOM), 0, 0);
    wall.rect(0, 0, W, 6, '#3a2420');
    wall.rect(0, 150, W, 32, '#6b3f26'); wall.rect(0, 150, W, 3, '#8a5a36');
    for (let x = 6; x < W; x += 40) wall.box(x, 156, 34, 22, '#55311e');
    for (const [x, y, w, h] of WINDOWS) {
      wall.ctx.clearRect(x, y, w, h);
      wall.box(x - 4, y - 4, w + 8, h + 8, '#5a3420'); wall.box(x - 3, y - 3, w + 6, h + 6, '#8a5a36'); wall.box(x - 2, y - 2, w + 4, h + 4, '#a8754a');
      wall.rect(x - 6, y + h + 2, w + 12, 4, '#8a5a36');
      wall.vl(x + w / 2, y, y + h, '#5a3420');
    }
    this.wallImg = this.add.image(0, 0, tex(this, 'cabwall:' + c.wallpaper, wall.canvas)).setOrigin(0).setDepth(2);
    const floor = new P(W, H - WALL_BOTTOM);
    floor.blit(floorCanvas(c.floor, W, H - WALL_BOTTOM), 0, 0);
    floor.rect(0, 0, W, 3, shade('#3a2420', 0));
    this.floorImg = this.add.image(0, WALL_BOTTOM, tex(this, 'cabfloor:' + c.floor, floor.canvas)).setOrigin(0).setDepth(2);
    const ck = tex(this, `cabcurtain:${c.curtain}`, curtainCanvas(c.curtain, 20, 92));
    for (const [x, y, w] of WINDOWS) {
      this.curtains.push(this.add.image(x - 8, y - 8, ck).setOrigin(0).setDepth(3));
      this.curtains.push(this.add.image(x + w - 12, y - 8, ck).setOrigin(0).setDepth(3).setFlipX(true));
      const rod = this.add.rectangle(x - 10, y - 10, w + 20, 2, 0xc9a24a).setOrigin(0).setDepth(3);
      this.curtains.push(rod as unknown as Phaser.GameObjects.Image);
    }
    this.drawBoard();
  }

  /** Postcard board between the windows: fills as the journey grows. */
  drawBoard() {
    this.board?.destroy();
    const save = store.get().save;
    const got = ACTIVE_CITIES.filter((c) => ownsPostcard(c.id, save));
    const p = new P(110, 74);
    p.rect(0, 0, 110, 74, '#6b4329'); p.rect(3, 3, 104, 68, '#c9a074');
    for (let i = 0; i < 300; i++) p.px((i * 37) % 104 + 3, (i * 53) % 68 + 3, '#b48a60');
    got.slice(-12).forEach((c, i) => {
      const x = 6 + (i % 4) * 25, y = 6 + Math.floor(i / 4) * 21;
      const pc = postcardArt(c.id);
      p.rect(x - 1, y - 1, 24, 17, '#f4efe2');
      p.blitScaled(pc, x, y, 22, 14);
      p.px(x + 11, y - 1, '#c0392b');
    });
    drawText(p, `${got.length}/${TOTAL}`, 74, 64, '#5a3420', { small: true });
    this.board = this.add.image(W / 2, 40, tex(this, 'board:' + got.length + ':' + got.map((c) => c.id).join(','), p.canvas)).setOrigin(0.5, 0).setDepth(3);
  }

  drawFixtures() {
    // patterned seats on both sides (like the reference) and the tea table
    const seat = (flip: boolean) => {
      const p = new P(150, 70);
      p.rect(0, 0, 150, 34, '#b8453a'); p.rect(0, 30, 150, 22, '#a33a30'); p.rect(0, 52, 150, 18, '#5a2a24');
      for (let y = 4; y < 50; y += 8) for (let x = (y % 16) ? 4 : 10; x < 150; x += 12) { p.px(x, y, '#e07a5a'); p.px(x + 1, y + 1, '#e07a5a'); p.px(x - 1, y + 1, '#e07a5a'); p.px(x, y + 2, '#e07a5a'); }
      p.rect(0, 30, 150, 2, '#d0604a'); p.box(0, 0, 150, 52, '#7a2a24');
      if (flip) { const q = new P(150, 70); q.blit(p, 0, 0, true); return q; }
      return p;
    };
    this.add.image(0, 270, tex(this, 'seatL', seat(false).canvas)).setOrigin(0, 1).setDepth(6);
    this.add.image(480, 270, tex(this, 'seatR', seat(true).canvas)).setOrigin(1, 1).setDepth(6);
    const t = new P(96, 70);
    t.rect(0, 0, 96, 8, '#b8743e'); t.rect(0, 0, 96, 2, '#d89a5a'); t.rect(0, 8, 96, 3, '#8a5228');
    for (let x = 4; x < 92; x += 9) t.hl(x, x + 5, 4, '#a8683a');
    t.rect(44, 11, 8, 59, '#6b4329');
    this.add.image(240, 196, tex(this, 'cabtable', t.canvas)).setOrigin(0.5, 0).setDepth(7);
    // chai mug with steam
    const m = new P(14, 14);
    m.rect(2, 2, 9, 11, '#7a7a90'); m.rect(2, 2, 9, 2, '#c98b5a'); m.rect(11, 5, 3, 5, '#7a7a90'); m.ctx.clearRect(12, 6, 1, 3); m.vl(4, 4, 11, '#9a9ab0');
    this.add.image(240, 196, tex(this, 'mug', m.canvas)).setOrigin(0.5, 1).setDepth(7.6);
  }

  syncItems() {
    const placed = store.get().save.cabin.placed;
    const seen = new Set<string>();
    for (const pl of placed) {
      const def = ITEM[pl.id];
      if (!def) continue;
      seen.add(pl.uid);
      let s = this.sprites.get(pl.uid);
      if (!s) {
        const k = tex(this, 'item:' + pl.id, itemCanvas(pl.id));
        s = this.add.image(pl.x, pl.y, k).setOrigin(0.5, def.mount === 'wall' ? 0.5 : 1).setInteractive({ draggable: true, useHandCursor: true });
        s.setData('uid', pl.uid).setData('id', pl.id);
        s.on('pointerdown', () => this.select(pl.uid));
        this.input.setDraggable(s);
        this.sprites.set(pl.uid, s);
        s.setScale(0.2); this.tweens.add({ targets: s, scale: 1, duration: 300, ease: 'Back.easeOut' });
      }
      s.setPosition(pl.x, pl.y).setDepth(this.depthFor(def.mount, pl.y));
    }
    for (const [uid, s] of this.sprites) if (!seen.has(uid)) { s.destroy(); this.sprites.delete(uid); if (this.selected === uid) this.select(null); }
  }

  select(uid: string | null) {
    if (this.selected && this.sprites.get(this.selected)) this.sprites.get(this.selected)!.clearTint();
    this.selected = uid;
    if (uid) { this.sprites.get(uid)?.setTint(0xfff0b0); audio.click(); }
    bus.emit('cabin:select', { uid });
  }

  update(_t: number, dtMs: number) {
    const dt = dtMs / 1000;
    for (const v of this.views) v.tilePositionX += 60 * dt * (v.getData('f') as number);
    this.steamT += dt;
    if (this.steamT > 0.4) {
      this.steamT = 0;
      const sp = new P(4, 4); sp.circ(2, 2, 1, '#ffffff');
      const s = this.add.image(240 + Math.random() * 2, 184, tex(this, 'cabsteam', sp.canvas)).setDepth(7.7).setAlpha(0.7);
      this.tweens.add({ targets: s, y: 150, x: s.x + Phaser.Math.Between(-6, 6), alpha: 0, scale: 2.5, duration: 2200, onComplete: () => s.destroy() });
    }
  }
}
