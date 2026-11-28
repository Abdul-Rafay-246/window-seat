import { useSyncExternalStore } from 'react';
import { CITY, START_CITY, DEMO, TOTAL } from '../data/cities';
import { ITEMS, ITEM, DEFAULT_CURTAIN, DEFAULT_FLOOR, DEFAULT_WALL } from '../data/items';
import { findRoute, ROUTES } from '../data/routes';
import type { RouteDef } from '../data/types';
import { LocalLedger, OwnedCollectible, ChainStatus, makeUid } from './ledger';

// ---------------------------------------------------------------------------
// Game state + persistence (localStorage). Small external store consumed by
// React via useSyncExternalStore and by Phaser scenes via getState().
// ---------------------------------------------------------------------------

const SAVE_KEY = 'window-seat/save/v1';
const SETTINGS_KEY = 'window-seat/settings/v1';

export interface PlacedItem { uid: string; id: string; x: number; y: number }
export interface Ticket { uid: string; from: string; to: string; routeId: string; km: number; train: string; gameMinutes: number; realTime: string }
export interface JournalEntry {
  cityId: string;
  firstArrival: string;
  gameMinutes: number;
  character: string;
  puzzle?: string;
  result: 'visited' | 'solved' | 'waved';
  souvenirs: string[];
  postcard: boolean;
  note: string;
  landmark: string;
  from?: string;
}
export interface SaveData {
  version: 1;
  startedAt: string;
  currentCity: string;
  visited: Record<string, { first: string; count: number; gameMinutes: number }>;
  solved: Record<string, { at: string; puzzle: string; hints: number; tries: number }>;
  waved: string[];
  owned: OwnedCollectible[];
  journal: JournalEntry[];
  tickets: Ticket[];
  cabin: { wallpaper: string; floor: string; curtain: string; placed: PlacedItem[] };
  points: number;
  gameMinutes: number; // minutes since Day 1, 00:00
  usedWords: string[];
}
export interface Settings { master: number; music: number; sfx: number; ambience: number; muted: boolean; reducedMotion: boolean }

export interface Reward {
  cityId: string;
  postcard: boolean;
  items: string[];
  points: number;
  bonus: string[];
  replay: boolean;
}

const DEFAULT_SETTINGS: Settings = { master: 0.8, music: 0.55, sfx: 0.8, ambience: 0.6, muted: false, reducedMotion: false };

function freshSave(): SaveData {
  const now = new Date().toISOString();
  const starters = ITEMS.filter((i) => i.unlock.start).map<OwnedCollectible>((i) => ({ uid: makeUid('item'), kind: 'item', ref: i.id, acquiredAt: now, source: 'starter', chain: { status: 'local' } }));
  return {
    version: 1, startedAt: now, currentCity: START_CITY, visited: {}, solved: {}, waved: [], owned: starters, journal: [], tickets: [],
    cabin: {
      wallpaper: DEFAULT_WALL, floor: DEFAULT_FLOOR, curtain: DEFAULT_CURTAIN,
      placed: [{ uid: makeUid('p'), id: 'f-thermos', x: 236, y: 198 }, { uid: makeUid('p'), id: 'f-money-plant', x: 222, y: 198 }, { uid: makeUid('p'), id: 'f-ticket-first', x: 120, y: 86 }],
    },
    points: 0, gameMinutes: 7 * 60, usedWords: [],
  };
}

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function persist(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable: play continues in memory */ }
}

interface State { save: SaveData; hasSave: boolean; settings: Settings }
let state: State = {
  save: load<SaveData>(SAVE_KEY) ?? freshSave(),
  hasSave: !!load<SaveData>(SAVE_KEY),
  settings: { ...DEFAULT_SETTINGS, ...(load<Settings>(SETTINGS_KEY) ?? {}) },
};
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function setSave(fn: (s: SaveData) => SaveData) {
  state = { ...state, save: fn(state.save), hasSave: true };
  persist(SAVE_KEY, state.save);
  emit();
}

export const store = {
  get: () => state,
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
};
export function useGame<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => sel(state));
}

export const ledger = new LocalLedger(() => state.save.owned, (next) => setSave((s) => ({ ...s, owned: next })));

// ---------- selectors ----------
export const postcardCount = (s: SaveData = state.save) => s.owned.filter((o) => o.kind === 'postcard').length;
export const ownsItem = (id: string, s: SaveData = state.save) => s.owned.some((o) => o.kind === 'item' && o.ref === id);
export const ownsPostcard = (city: string, s: SaveData = state.save) => s.owned.some((o) => o.kind === 'postcard' && o.ref === city);
export const ownedItems = (s: SaveData = state.save) => Array.from(new Set(s.owned.filter((o) => o.kind === 'item').map((o) => o.ref))).filter((id) => ITEM[id]);
export const cleared = (city: string, s: SaveData = state.save) => !!s.solved[city] || s.waved.includes(city);

/** Can the player ride this route from `from` right now? */
export function routeStatus(r: RouteDef, from: string, s: SaveData = state.save): { open: boolean; reason?: string } {
  if (r.unlock.requiresSolvedAt && !cleared(from, s)) return { open: false, reason: `Meet the traveller at ${CITY[from].name} first` };
  const need = r.unlock.postcards ?? 0;
  if (need > postcardCount(s)) return { open: false, reason: `Needs ${need} postcards` };
  return { open: true };
}

/** Shortest path over open routes (for revisiting discovered stations). */
export function findPath(from: string, to: string, s: SaveData = state.save): string[] | null {
  if (from === to) return [from];
  const prev: Record<string, string> = {};
  const q = [from];
  const seen = new Set([from]);
  while (q.length) {
    const c = q.shift()!;
    for (const r of ROUTES) {
      if (r.a !== c && r.b !== c) continue;
      const n = r.a === c ? r.b : r.a;
      if (seen.has(n) || !routeStatus(r, c, s).open) continue;
      // can only pass *through* stations already visited
      if (n !== to && !s.visited[n]) continue;
      seen.add(n);
      prev[n] = c;
      if (n === to) {
        const path = [to];
        let k = to;
        while (prev[k]) { k = prev[k]; path.unshift(k); }
        return path;
      }
      q.push(n);
    }
  }
  return null;
}

export function formatGameTime(min: number) {
  const day = Math.floor(min / 1440) + 1;
  const m = min % 1440;
  return `Day ${day}, ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// ---------- actions ----------
export const actions = {
  newGame() {
    state = { ...state, save: freshSave(), hasSave: true };
    persist(SAVE_KEY, state.save);
    emit();
  },
  /** Record arrival at a city after travelling `path` (path[0] = origin). */
  arrive(cityId: string, path: string[] = []) {
    setSave((s) => {
      let minutes = s.gameMinutes;
      const tickets = [...s.tickets];
      for (let i = 0; i + 1 < path.length; i++) {
        const r = findRoute(path[i], path[i + 1]);
        if (!r) continue;
        minutes += r.minutes + 10;
        tickets.push({ uid: makeUid('t'), from: path[i], to: path[i + 1], routeId: r.id, km: r.km, train: r.train.name, gameMinutes: minutes, realTime: new Date().toISOString() });
      }
      const v = s.visited[cityId];
      const visited = { ...s.visited, [cityId]: v ? { ...v, count: v.count + 1 } : { first: new Date().toISOString(), count: 1, gameMinutes: minutes } };
      const journal = [...s.journal];
      if (!v) {
        const c = CITY[cityId];
        journal.push({
          cityId, firstArrival: new Date().toISOString(), gameMinutes: minutes, character: `${c.character.name}, ${c.character.role}`,
          result: 'visited', souvenirs: [], postcard: false, landmark: c.landmarkName, from: path.length > 1 ? path[path.length - 2] : undefined,
          note: arrivalNote(cityId, path.length > 1 ? path[path.length - 2] : undefined),
        });
      }
      return { ...s, currentCity: cityId, visited, journal, tickets, gameMinutes: minutes };
    });
  },
  solve(cityId: string, info: { puzzle: string; hints: number; tries: number; perfect?: boolean; word?: string }): Reward {
    const s0 = state.save;
    const replay = !!s0.solved[cityId];
    const c = CITY[cityId];
    const granted: string[] = [];
    let postcard = false;
    const bonus: string[] = [];
    let points = replay ? 25 : 100;
    if (!replay) {
      if (ledger.grant('postcard', cityId, `challenge:${cityId}`)) postcard = true;
      ledger.grant('stamp', cityId, `challenge:${cityId}`);
      for (const id of [c.souvenir, c.decor, ...ITEMS.filter((i) => i.unlock.city === cityId && i.id !== c.souvenir && i.id !== c.decor).map((i) => i.id)])
        if (ledger.grant('item', id, `challenge:${cityId}`)) granted.push(id);
      const pc = postcardCount();
      for (const i of ITEMS) if (i.unlock.postcards && milestone(i.unlock.postcards) <= pc && !ownsItem(i.id)) if (ledger.grant('item', i.id, `milestone:${i.unlock.postcards}`)) granted.push(i.id);
      if (info.hints === 0) { points += 50; bonus.push('No hints used +50'); }
      if (info.perfect) { points += 25; bonus.push('Sharp first try +25'); }
      if (c.rarity === 'legendary') { points += 50; bonus.push('Legendary destination +50'); }
    }
    setSave((s) => {
      const journal = s.journal.map((j) => j.cityId === cityId
        ? { ...j, result: 'solved' as const, puzzle: info.puzzle, postcard: j.postcard || postcard, souvenirs: Array.from(new Set([...j.souvenirs, ...granted.filter((g) => g.startsWith('sv-') || g.startsWith('dc-'))])), note: j.result === 'solved' ? j.note : solvedNote(cityId, info.puzzle) }
        : j);
      return {
        ...s,
        solved: replay ? s.solved : { ...s.solved, [cityId]: { at: new Date().toISOString(), puzzle: info.puzzle, hints: info.hints, tries: info.tries } },
        waved: s.waved.filter((w) => w !== cityId),
        journal, points: s.points + points,
        usedWords: info.word ? [...s.usedWords, info.word].slice(-60) : s.usedWords,
      };
    });
    return { cityId, postcard, items: granted, points, bonus, replay };
  },
  wave(cityId: string) {
    setSave((s) => ({
      ...s,
      waved: s.solved[cityId] || s.waved.includes(cityId) ? s.waved : [...s.waved, cityId],
      journal: s.journal.map((j) => (j.cityId === cityId && j.result === 'visited' ? { ...j, result: 'waved', note: j.note + ' We said goodbye before finishing the puzzle; perhaps next time.' } : j)),
    }));
  },
  placeItem(id: string, x: number, y: number) {
    setSave((s) => ({ ...s, cabin: { ...s.cabin, placed: [...s.cabin.placed, { uid: makeUid('p'), id, x: Math.round(x), y: Math.round(y) }] } }));
  },
  moveItem(uid: string, x: number, y: number) {
    setSave((s) => ({ ...s, cabin: { ...s.cabin, placed: s.cabin.placed.map((p) => (p.uid === uid ? { ...p, x: Math.round(x), y: Math.round(y) } : p)) } }));
  },
  removeItem(uid: string) {
    setSave((s) => ({ ...s, cabin: { ...s.cabin, placed: s.cabin.placed.filter((p) => p.uid !== uid) } }));
  },
  setFinish(kind: 'wallpaper' | 'floor' | 'curtain', id: string) {
    setSave((s) => ({ ...s, cabin: { ...s.cabin, [kind]: id } }));
  },
  /** Record on-chain status for collectibles (postcards / items) after a mint attempt. */
  setChainStatus(arts: { kind: 'postcard' | 'item'; ref: string }[], status: ChainStatus['status'], extra: Partial<ChainStatus> = {}) {
    const key = new Set(arts.map((a) => a.kind + ':' + a.ref));
    setSave((s) => ({
      ...s,
      owned: s.owned.map((o) => (key.has(o.kind + ':' + o.ref) ? { ...o, chain: { ...o.chain, ...extra, status, updatedAt: new Date().toISOString() } } : o)),
    }));
  },
  updateSettings(patch: Partial<Settings>) {
    state = { ...state, settings: { ...state.settings, ...patch } };
    persist(SETTINGS_KEY, state.settings);
    emit();
  },
  resetProgress() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    state = { ...state, save: freshSave(), hasSave: false };
    emit();
  },
};

/** In the demo, milestones scale down so the cabin still grows across 10 cities. */
export const milestone = (p: number) => (DEMO ? Math.min(TOTAL, Math.max(2, Math.round(Math.sqrt(p) * 1.45))) : p);

function arrivalNote(cityId: string, from?: string) {
  const c = CITY[cityId];
  const intro = from ? `The train from ${CITY[from].name} pulled into ${c.name}` : `My journey began at ${c.name}`;
  const moods: Record<string, string> = {
    sunrise: 'just as the sky turned pink', morning: 'on a fresh, bright morning', afternoon: 'in the slow gold of the afternoon',
    sunset: 'as the sun went down in orange and rose', night: 'late at night, the platform lit by lamps',
  };
  return `${intro} ${moods[c.scene.tod]}. ${c.character.name} was waiting on the platform. ${c.caption}`;
}
function solvedNote(cityId: string, puzzle: string) {
  const c = CITY[cityId];
  return `${arrivalNote(cityId)} We solved a ${puzzle} together and I left with a postcard of ${c.landmarkName}. ${c.character.name} said: "${c.character.lines.bye}"`;
}
