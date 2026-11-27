// Typed event bus between Phaser scenes and the React UI.
export interface BusEvents {
  'station:ready': { cityId: string };
  'station:talk': { cityId: string };
  'station:near': { near: boolean };
  'station:departed': { cityId: string };
  'travel:caption': { text: string; sub?: string };
  'travel:progress': { t: number; from: string; to: string; passing?: string };
  'travel:arrived': { cityId: string };
  'cabin:select': { uid: string | null };
  'scene:changed': { scene: string };
}
type Handler<K extends keyof BusEvents> = (p: BusEvents[K]) => void;
const handlers: { [K in keyof BusEvents]?: Set<Handler<K>> } = {};

export const bus = {
  on<K extends keyof BusEvents>(k: K, h: Handler<K>) {
    ((handlers[k] ??= new Set() as never) as Set<Handler<K>>).add(h);
    return () => { (handlers[k] as Set<Handler<K>>).delete(h); };
  },
  emit<K extends keyof BusEvents>(k: K, p: BusEvents[K]) {
    (handlers[k] as Set<Handler<K>> | undefined)?.forEach((h) => h(p));
  },
};
