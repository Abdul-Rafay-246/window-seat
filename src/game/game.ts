import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { StationScene } from './scenes/StationScene';
import { TravelScene } from './scenes/TravelScene';
import { CabinScene } from './scenes/CabinScene';
import { bus } from './bus';

// Phaser owns the pixel world; React owns menus and overlays. This module is
// the single bridge React uses to drive scenes.

let game: Phaser.Game | null = null;
const SCENES = ['menu', 'station', 'travel', 'cabin'] as const;
type SceneKey = (typeof SCENES)[number];

export function createGame(parent: HTMLElement) {
  if (game) return game;
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 480,
    height: 270,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#1b1430',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [MenuScene, StationScene, TravelScene, CabinScene],
    input: { keyboard: true },
    audio: { noAudio: true },
    banner: false,
    // ?bg drives the loop with timers (useful when the tab is in the background, e.g. automated testing)
    fps: { forceSetTimeOut: new URLSearchParams(location.search).has('bg'), target: 60 },
  });
  if (import.meta.env.DEV) (window as unknown as { __ws: Phaser.Game }).__ws = game;
  return game;
}

function run(key: SceneKey, data?: object) {
  if (!game) return;
  for (const k of SCENES) if (k !== key && game.scene.isActive(k)) game.scene.stop(k);
  game.scene.start(key, data);
  bus.emit('scene:changed', { scene: key });
}

export const gameApi = {
  menu: () => run('menu'),
  station: (cityId: string, arrive = false) => run('station', { cityId, arrive }),
  travel: (path: string[]) => run('travel', { path }),
  cabin: () => run('cabin'),
  depart(onDone: () => void) {
    const s = game?.scene.getScene('station') as StationScene | undefined;
    if (s && game?.scene.isActive('station')) s.depart(onDone);
    else onDone();
  },
  /** Walk to the waiting character (if needed) and start the conversation. */
  talk() {
    const s = game?.scene.getScene('station') as StationScene | undefined;
    if (s && game?.scene.isActive('station')) s.requestTalk();
  },
  lockStation(v: boolean) {
    const s = game?.scene.getScene('station') as StationScene | undefined;
    if (s && game?.scene.isActive('station')) s.setInputLocked(v);
  },
  fastTravel(v: boolean) {
    const s = game?.scene.getScene('travel') as TravelScene | undefined;
    if (s && game?.scene.isActive('travel')) s.setFast(v);
  },
  setKeyboard(enabled: boolean) {
    if (game?.input.keyboard) game.input.keyboard.enabled = enabled;
  },
};
