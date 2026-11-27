import type { WordCategory } from './types';
import { LINES, ROUTES } from './routes';
import { ACTIVE_CITIES, CITY } from './cities';
import { LANDMARKS, QUIZ_LANDMARKS } from '../art/landmarks';

// ---------------------------------------------------------------------------
// Curated puzzle content + generators. Every Wordle answer is a real word
// with a hint; guesses are validated against the curated dictionary below.
// ---------------------------------------------------------------------------

export interface WordEntry { word: string; hint: string }

export const WORDS: Record<WordCategory, WordEntry[]> = {
  railway: [
    { word: 'TRAIN', hint: 'You are riding one right now.' }, { word: 'TRACK', hint: 'Two rails and many sleepers.' },
    { word: 'COACH', hint: 'A passenger carriage.' }, { word: 'BERTH', hint: 'A sleeping bunk on an overnight train.' },
    { word: 'WAGON', hint: 'A goods carriage.' }, { word: 'GAUGE', hint: 'The distance between the rails (ours is broad).' },
    { word: 'STEAM', hint: 'What old locomotives ran on.' }, { word: 'DEPOT', hint: 'Where locomotives sleep and get repaired.' },
    { word: 'GUARD', hint: 'Waves the green flag from the last carriage.' }, { word: 'BOGIE', hint: 'The wheel frame under a carriage.' },
    { word: 'BRAKE', hint: 'Stops the train.' }, { word: 'CABIN', hint: 'Your own little room on the train.' },
    { word: 'SHUNT', hint: 'To move carriages from one track to another in a yard.' }, { word: 'RAILS', hint: 'Steel lines the wheels roll on.' },
  ],
  food: [
    { word: 'KHEER', hint: 'Rice pudding, cooked slowly in milk.' }, { word: 'LASSI', hint: 'A cool yoghurt drink, sweet or salty.' },
    { word: 'HALWA', hint: 'A dense sweet; Multan is famous for the sohan kind.' }, { word: 'CHAAT', hint: 'Tangy, spicy street snack with chickpeas.' },
    { word: 'KEBAB', hint: 'Grilled meat on a skewer.' }, { word: 'PULAO', hint: 'Fragrant rice cooked in broth.' },
    { word: 'MANGO', hint: 'King of fruits; Sindhri and Chaunsa are famous.' }, { word: 'CHANA', hint: 'Chickpeas.' },
    { word: 'PAAYE', hint: 'Slow-cooked trotters, a winter breakfast.' }, { word: 'KULFI', hint: 'Dense frozen milk dessert on a stick.' },
    { word: 'TIKKA', hint: 'Marinated grilled pieces of meat.' }, { word: 'GAJAR', hint: 'Carrot, as in a winter halwa.' },
  ],
  culture: [
    { word: 'TABLA', hint: 'A pair of hand drums.' }, { word: 'SITAR', hint: 'A long-necked string instrument.' },
    { word: 'RABAB', hint: 'A lute-like instrument loved in Peshawar.' }, { word: 'KURTA', hint: 'A long loose shirt.' },
    { word: 'AJRAK', hint: 'Block-printed Sindhi shawl in deep red and indigo.' }, { word: 'HENNA', hint: 'Mehndi, painted on hands for celebrations.' },
    { word: 'SHAWL', hint: 'Wrapped around the shoulders in winter.' }, { word: 'KITES', hint: 'They once filled Lahore\'s sky at Basant.' },
    { word: 'VERSE', hint: 'A line of poetry.' }, { word: 'DRUMS', hint: 'The dhol is one of these.' }, { word: 'DANCE', hint: 'Bhangra or luddi.' },
  ],
  geography: [
    { word: 'INDUS', hint: 'The great river of Pakistan.' }, { word: 'HUNZA', hint: 'A valley in Gilgit-Baltistan famous for apricots.' },
    { word: 'NARAN', hint: 'A summer town in the Kaghan Valley.' }, { word: 'KAGAN', hint: 'A valley in Mansehra district (also spelt Kaghan).' },
    { word: 'DELTA', hint: 'Where the Indus fans out into the sea.' }, { word: 'OASIS', hint: 'Water and palms in the desert.' },
    { word: 'DUNES', hint: 'Hills of sand in Thar and Cholistan.' }, { word: 'PLAIN', hint: 'Flat land, like most of Punjab.' },
    { word: 'RIVER', hint: 'Ravi, Chenab and Jhelum are all one.' }, { word: 'PEAKS', hint: 'K2 and Nanga Parbat are famous ones.' },
    { word: 'GORGE', hint: 'A deep narrow valley cut by a river.' }, { word: 'BOLAN', hint: 'The pass the railway climbs to reach Quetta.' },
    { word: 'COAST', hint: 'Where the land meets the Arabian Sea.' },
  ],
  urdu: [
    { word: 'SAFAR', hint: 'Urdu for "journey".' }, { word: 'KITAB', hint: 'Urdu for "book".' }, { word: 'DOSTI', hint: 'Urdu for "friendship".' },
    { word: 'SUBAH', hint: 'Urdu for "morning".' }, { word: 'CHAND', hint: 'Urdu for "moon".' }, { word: 'DUNIA', hint: 'Urdu for "world".' },
    { word: 'KHUSH', hint: 'Urdu for "happy".' }, { word: 'ZAMIN', hint: 'Urdu for "land" or "earth".' }, { word: 'NAZAR', hint: 'Urdu for "gaze" (or the evil eye).' },
    { word: 'SABAQ', hint: 'Urdu for "lesson".' }, { word: 'BADAL', hint: 'Urdu for "cloud".' }, { word: 'DARYA', hint: 'Urdu for "river".' },
  ],
  nature: [
    { word: 'PINES', hint: 'Evergreen trees of the Hazara hills.' }, { word: 'CEDAR', hint: 'Deodar, the national tree.' },
    { word: 'CLOUD', hint: 'It brings the monsoon.' }, { word: 'STONE', hint: 'A small piece of rock.' }, { word: 'BLOOM', hint: 'What flowers do in spring.' },
    { word: 'PETAL', hint: 'Part of a flower.' }, { word: 'LOTUS', hint: 'A water flower.' }, { word: 'EAGLE', hint: 'A great bird of prey.' },
    { word: 'HERON', hint: 'A tall wading bird by the river.' }, { word: 'CRANE', hint: 'Migrating bird (also a machine at the port).' },
    { word: 'WHEAT', hint: 'Punjab\'s golden crop.' }, { word: 'FIELD', hint: 'An open area of farmland.' }, { word: 'FROST', hint: 'Ice crystals on a cold morning.' },
  ],
  crafts: [
    { word: 'CLOTH', hint: 'What looms make.' }, { word: 'LOOMS', hint: 'Machines for weaving.' }, { word: 'WEAVE', hint: 'To make cloth from threads.' },
    { word: 'KILNS', hint: 'Ovens for firing pottery.' }, { word: 'GLAZE', hint: 'Glassy coating on Multani blue pottery.' },
    { word: 'CARVE', hint: 'What Chiniot craftsmen do to wood.' }, { word: 'QUILT', hint: 'A ralli is a patchwork one.' },
    { word: 'BEADS', hint: 'Strung together for jewellery.' }, { word: 'BRASS', hint: 'A golden metal for pots and bells.' },
    { word: 'WOVEN', hint: 'Made on a loom.' }, { word: 'TILES', hint: 'Kashi work covers walls in these.' }, { word: 'LINEN', hint: 'Cloth made from flax.' },
  ],
};

const COMMON = `about above abuse actor acute adapt admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter among anger angle angry apart apple apply arena argue arise array aside asset audio audit avoid award aware badly baker bases basic basis beach began begin begun being below bench birth black blame blind block blood board boost booth bound brain brand bread break breed brief bring broad broke brown build built buyer cable carry catch cause chain chair chart chase cheap check chest chief child chose civil claim class clean clear click clock close coach coast could count court cover craft crash cream crime cross crowd crown curve cycle daily dance dated dealt death debut delay depth doing doubt dozen draft drama drawn dream dress drill drink drive drove dying eager early earth eight elite empty enemy enjoy enter entry equal error event every exact exist extra faith false fault fiber field fifth fifty fight final first fixed flash fleet floor fluid focus force forth forty forum found frame frank fraud fresh front fruit fully funny giant given glass globe going grace grade grand grant grass great green gross group grown guard guess guest guide happy heart heavy hence horse hotel house human ideal image index inner input issue joint judge known label large laser later laugh layer learn lease least leave legal level light limit links lives local logic loose lower lucky lunch lying magic major maker march match maybe mayor meant media metal might minor minus mixed model money month moral motor mount mouse mouth movie music needs never newly night noise north noted novel nurse occur ocean offer often order other ought paint panel paper party peace phase phone photo piece pilot pitch place plain plane plant plate point pound power press price pride prime print prior prize proof proud prove queen quick quiet quite radio raise range rapid ratio reach ready refer right rival river rough round route royal rural scale scene scope score sense serve seven shall shape share sharp sheet shelf shell shift shirt shock shoot short shown sight since sixth sixty sized skill sleep slide small smart smile smoke solid solve sorry sound south space spare speak speed spend spent split spoke sport staff stage stake stand start state steel stick still stock stone stood store storm story strip stuck study stuff style sugar suite super sweet table taken taste taxes teach teeth thank theft their theme there these thick thing think third those three threw throw tight times tired title today topic total touch tough tower trade treat trend trial tried tries truck truly trust truth twice under union unity until upper upset urban usage usual valid value video virus visit vital voice waste watch water wheel where which while white whole whose woman women world worry worse worst worth would wound write wrong wrote yield young youth adore agile amber angel ankle apron arrow aroma bacon badge bagel basil beard beast berry bison blaze bless bliss bloom blush boast bonus boots brave bride brisk broom brush bunny camel candy canoe cargo cedar charm cheer chess chick chili choir cider cliff cloak cloud clove coral couch crane crisp crumb curry daisy delta dough drift eagle elbow ember fable fairy feast fence ferry flame flock flour flute foggy frost gecko ghost glove grape gravy guava hazel heron honey hound ivory jelly jewel juice knife koala latch lemon lilac linen llama lotus lunar maple melon merry mirth misty mocha moose mossy nutty oasis olive onion opera otter panda pansy pasta peach pearl pecan penny petal piano pinch pixel pizza plaza plume poppy porch quail quilt raven reign relax ridge roast robin rusty saint salad salty sauce scarf scent shade shawl sheep shine shore skate slate snowy spice spoon spray squid stamp steam stork sunny swamp swift syrup tango tasty thorn tiger toast topaz towel train tulip tunic twirl vapor vivid waltz whale wheat witty yacht zebra tents track rails wagon depot brake cabin dunes peaks gorge pines kilns glaze carve beads brass woven tiles looms weave cloth drums verse kites henna sitar tabla kurta mango kebab lassi chaat`;

export const DICTIONARY = new Set<string>([
  ...COMMON.split(/\s+/).filter((w) => w.length === 5).map((w) => w.toUpperCase()),
  ...Object.values(WORDS).flat().map((e) => e.word),
]);

export function pickWord(cat: WordCategory, avoid: string[] = []): WordEntry {
  const list = WORDS[cat];
  const fresh = list.filter((e) => !avoid.includes(e.word));
  const pool = fresh.length ? fresh : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export type Mark = 'hit' | 'near' | 'miss';
export function scoreGuess(guess: string, answer: string): Mark[] {
  const res: Mark[] = Array(guess.length).fill('miss');
  const counts: Record<string, number> = {};
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) res[i] = 'hit';
    else counts[answer[i]] = (counts[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (res[i] === 'hit') continue;
    if (counts[guess[i]]) { res[i] = 'near'; counts[guess[i]]--; }
  }
  return res;
}

// ---------- landmark quiz ----------
export interface LandmarkQuestion { id: string; options: string[]; answer: string; fact: string }
export function landmarkQuestion(id?: string): LandmarkQuestion {
  const target = id && LANDMARKS[id] ? id : QUIZ_LANDMARKS[Math.floor(Math.random() * QUIZ_LANDMARKS.length)];
  const answer = LANDMARKS[target].name;
  const others = shuffle(QUIZ_LANDMARKS.filter((x) => x !== target)).slice(0, 3).map((x) => LANDMARKS[x].name);
  return { id: target, answer, options: shuffle([answer, ...others]), fact: LANDMARKS[target].fact };
}

// ---------- city clues ----------
export interface ClueQuestion { city: string; clues: string[]; options: string[] }
export function clueQuestion(exclude: string): ClueQuestion {
  const pool = ACTIVE_CITIES.filter((c) => c.id !== exclude);
  const target = pool[Math.floor(Math.random() * pool.length)];
  const sameRegion = shuffle(pool.filter((c) => c.id !== target.id && c.region === target.region));
  const rest = shuffle(pool.filter((c) => c.id !== target.id && c.region !== target.region));
  const others = [...sameRegion.slice(0, 2), ...rest].slice(0, 3);
  return { city: target.id, clues: target.clues, options: shuffle([target.id, ...others.map((c) => c.id)]) };
}

// ---------- railway puzzles ----------
export interface OrderQuestion { line: string; answer: string[]; shuffled: string[] }
export function orderQuestion(): OrderQuestion {
  const line = LINES[Math.floor(Math.random() * LINES.length)];
  const n = Math.min(5, line.stops.length);
  const start = Math.floor(Math.random() * (line.stops.length - n + 1));
  let answer = line.stops.slice(start, start + n);
  if (Math.random() < 0.5) answer = [...answer].reverse();
  let shuffled = shuffle(answer);
  while (shuffled.join() === answer.join()) shuffled = shuffle(answer);
  return { line: line.name, answer, shuffled };
}

export interface TimetableQuestion { text: string; options: string[]; answer: string; explain: string }
export function timetableQuestion(): TimetableQuestion {
  const r = ROUTES.filter((x) => x.kind !== 'imagined')[Math.floor(Math.random() * ROUTES.length * 0.8) % ROUTES.filter((x) => x.kind !== 'imagined').length];
  const dep = (5 + Math.floor(Math.random() * 15)) * 60 + Math.floor(Math.random() * 12) * 5;
  const delay = Math.random() < 0.5 ? 0 : [10, 15, 20, 25, 35][Math.floor(Math.random() * 5)];
  const travel = Math.round(r.minutes / 5) * 5;
  const arr = dep + travel + delay;
  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const dur = `${Math.floor(travel / 60)}h ${String(travel % 60).padStart(2, '0')}m`;
  const text = `The ${r.train.name} leaves ${CITY[r.a].name} at ${fmt(dep)} for ${CITY[r.b].name}. The journey takes ${dur}${delay ? `, and the guard says it is running ${delay} minutes late` : ''}. When will it arrive?`;
  const answer = fmt(arr);
  const wrong = new Set<string>();
  for (const d of [-60, 60, -delay || -15, 30, -30, 45, 15]) { const w = fmt(arr + d); if (w !== answer) wrong.add(w); if (wrong.size >= 3) break; }
  return { text, answer, options: shuffle([answer, ...Array.from(wrong).slice(0, 3)]), explain: `${fmt(dep)} + ${dur}${delay ? ` + ${delay}m delay` : ''} = ${answer}` };
}

// Track tiles: bitmask of connections N=1 E=2 S=4 W=8
export const N = 1, E = 2, S = 4, Wd = 8;
export const rot = (m: number) => ((m << 1) | (m >> 3)) & 15;
export interface TrackPuzzle { w: number; h: number; tiles: number[]; entry: number; exit: number; path: number[]; solution: number[] }

export function trackPuzzle(w = 5, h = 4): TrackPuzzle {
  for (let attempt = 0; attempt < 200; attempt++) {
    const entry = Math.floor(Math.random() * h);
    const exit = Math.floor(Math.random() * h);
    const path = randomPath(w, h, entry, exit);
    if (!path || path.length < w + 1) continue;
    const tiles = new Array(w * h).fill(0);
    for (let i = 0; i < path.length; i++) {
      const c = path[i];
      const prev = i === 0 ? -1 : path[i - 1];
      const next = i === path.length - 1 ? -2 : path[i + 1];
      let m = 0;
      m |= prev === -1 ? Wd : dirTo(c, prev, w);
      m |= next === -2 ? E : dirTo(c, next, w);
      tiles[c] = m;
    }
    for (let i = 0; i < tiles.length; i++) if (!tiles[i]) tiles[i] = Math.random() < 0.5 ? N | S : N | E;
    // scramble rotations
    const scr = tiles.map((m) => { let t = m; const k = Math.floor(Math.random() * 4); for (let j = 0; j < k; j++) t = rot(t); return t; });
    if (trackSolved({ w, h, tiles: scr, entry, exit, path, solution: tiles })) continue;
    return { w, h, tiles: scr, entry, exit, path, solution: tiles };
  }
  const flat = new Array(w * h).fill(Wd | E);
  return { w, h, tiles: flat, entry: 0, exit: 0, path: Array.from({ length: w }, (_, i) => i), solution: flat };
}
function dirTo(a: number, b: number, w: number) {
  const ax = a % w, ay = Math.floor(a / w), bx = b % w, by = Math.floor(b / w);
  if (bx > ax) return E; if (bx < ax) return Wd; if (by > ay) return S; return N;
}
function randomPath(w: number, h: number, entry: number, exit: number): number[] | null {
  const seen = new Set<number>();
  const path: number[] = [];
  const target = exit * w + (w - 1);
  const dfs = (c: number): boolean => {
    path.push(c); seen.add(c);
    if (c === target) return true;
    const x = c % w, y = Math.floor(c / w);
    const nb = shuffle([[x + 1, y], [x, y - 1], [x, y + 1], [x - 1, y]].filter(([X, Y]) => X >= 0 && Y >= 0 && X < w && Y < h && !(X < x && Math.random() < 0.8)))
      .map(([X, Y]) => Y * w + X).filter((n) => !seen.has(n));
    for (const n of nb) if (dfs(n)) return true;
    path.pop();
    return false;
  };
  return dfs(entry * w) ? path : null;
}
/** Follow the line from the entry; true if it leaves through the exit. Returns visited cells too. */
export function traceTrack(p: TrackPuzzle): { ok: boolean; cells: number[] } {
  let x = 0, y = p.entry, from = Wd;
  const cells: number[] = [];
  for (let guard = 0; guard < p.w * p.h + 2; guard++) {
    if (x < 0 || y < 0 || y >= p.h) return { ok: false, cells };
    if (x >= p.w) return { ok: y === p.exit && from === Wd, cells };
    const c = y * p.w + x;
    const m = p.tiles[c];
    if (!(m & from)) return { ok: false, cells };
    cells.push(c);
    const out = m & ~from;
    if (out === E) { x++; from = Wd; } else if (out === Wd) { x--; from = E; } else if (out === N) { y--; from = S; } else if (out === S) { y++; from = N; } else return { ok: false, cells };
  }
  return { ok: false, cells };
}
export const trackSolved = (p: TrackPuzzle) => traceTrack(p).ok;

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
