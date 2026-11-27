import type { Biome, RouteDef, Sight } from './types';
import { CITY, DEMO } from './cities';

// ---------------------------------------------------------------------------
// The Window Seat Line: a connected railway network over all 50 cities.
// 'mainline' / 'branch' follow real Pakistan Railways corridors (simplified);
// 'heritage' revives closed lines; 'imagined' routes exist only in the world
// of Window Seat and are labelled as such everywhere in the game.
// Add a route by appending one entry to EDGES.
// ---------------------------------------------------------------------------

export const CITY_BIOME: Record<string, Biome> = {
  karachi: 'coast', hyderabad: 'sindh-plains', tandoadam: 'cotton', sukkur: 'indus', larkana: 'rice', jacobabad: 'sindh-plains',
  mirpurkhas: 'thar', quetta: 'balochistan', khuzdar: 'balochistan', turbat: 'makran', sadiqabad: 'cotton', rahimyarkhan: 'cholistan',
  khanpur: 'cholistan', bahawalpur: 'cholistan', bahawalnagar: 'cholistan', multan: 'cotton', khanewal: 'punjab-fields', muzaffargarh: 'indus',
  dgkhan: 'salt-range', dikhan: 'indus', vehari: 'cotton', pakpattan: 'punjab-fields', sahiwal: 'punjab-fields', okara: 'punjab-fields',
  kasur: 'mustard', lahore: 'urban', sheikhupura: 'rice', muridke: 'rice', kamoke: 'rice', gujranwala: 'punjab-fields', hafizabad: 'rice',
  daska: 'mustard', sialkot: 'punjab-fields', gujrat: 'punjab-fields', mandibahauddin: 'punjab-fields', jhelum: 'salt-range', chakwal: 'potohar',
  rawalpindi: 'potohar', islamabad: 'margalla', abbottabad: 'hazara', wah: 'potohar', peshawar: 'kp-valley', mardan: 'kp-valley', kohat: 'kp-valley',
  sargodha: 'citrus', jhang: 'punjab-fields', chiniot: 'punjab-fields', faisalabad: 'industrial', jaranwala: 'punjab-fields', gojra: 'punjab-fields',
};

type Edge = [string, string, RouteDef['kind'], string[], (Partial<Pick<RouteDef, 'biomes' | 'sights' | 'note' | 'unlock'>> & { train?: string })?];

const EDGES: Edge[] = [
  // ---- ML-1, Karachi to Peshawar ----
  ['karachi', 'hyderabad', 'mainline', ['Landhi', 'Jungshahi', 'Kotri'], { train: 'Khyber Mail', biomes: ['coast', 'urban', 'industrial', 'sindh-plains', 'indus'], sights: [{ at: 0.12, landmark: 'mazar-quaid', label: 'Leaving Karachi, the Mazar-e-Quaid glows behind us' }, { at: 0.38, label: 'Factories of Landhi and the old port road' }, { at: 0.8, piece: 'bridge', label: 'Crossing the Indus at Kotri' }] }],
  ['hyderabad', 'tandoadam', 'mainline', ['Hala Road'], { train: 'Khyber Mail', biomes: ['sindh-plains', 'cotton'] }],
  ['tandoadam', 'sukkur', 'mainline', ['Nawabshah', 'Padidan', 'Rohri'], { train: 'Khyber Mail', biomes: ['cotton', 'sindh-plains', 'indus'], sights: [{ at: 0.5, label: 'Nawabshah, the date-palm heart of Sindh' }, { at: 0.86, landmark: 'lansdowne-bridge', label: 'The iron spans of Sukkur over the Indus' }] }],
  ['sukkur', 'sadiqabad', 'mainline', ['Pano Aqil', 'Ghotki', 'Mirpur Mathelo'], { train: 'Khyber Mail', biomes: ['indus', 'sindh-plains', 'cotton'] }],
  ['sadiqabad', 'rahimyarkhan', 'mainline', [], { train: 'Khyber Mail', biomes: ['cotton', 'cholistan'], sights: [{ at: 0.4, landmark: 'bhong-mosque', label: 'The gold domes of Bhong on the horizon' }] }],
  ['rahimyarkhan', 'khanpur', 'mainline', [], { train: 'Tezgam', biomes: ['cholistan', 'cotton'] }],
  ['khanpur', 'bahawalpur', 'mainline', ['Liaquatpur', 'Samasata'], { train: 'Tezgam', biomes: ['cholistan', 'cotton', 'cholistan'], sights: [{ at: 0.6, landmark: 'derawar-fort', label: 'Far across the Cholistan: the bastions of Derawar' }] }],
  ['bahawalpur', 'multan', 'mainline', ['Lodhran', 'Adamwahan'], { train: 'Tezgam', biomes: ['cholistan', 'cotton', 'punjab-fields'], sights: [{ at: 0.5, piece: 'bridge', label: 'Crossing the Sutlej at Adamwahan' }] }],
  ['multan', 'khanewal', 'mainline', [], { train: 'Tezgam', biomes: ['cotton', 'punjab-fields'], sights: [{ at: 0.15, landmark: 'shah-rukn-e-alam', label: 'Multan\'s shrines catch the light' }] }],
  ['khanewal', 'sahiwal', 'mainline', ['Mian Channu', 'Chichawatni'], { train: 'Tezgam', biomes: ['punjab-fields', 'cotton', 'punjab-fields'], sights: [{ at: 0.7, landmark: 'harappa', label: 'Near Harappa, a city 4,500 years old' }] }],
  ['sahiwal', 'okara', 'mainline', [], { train: 'Tezgam', biomes: ['punjab-fields'] }],
  ['okara', 'lahore', 'mainline', ['Pattoki', 'Raiwind'], { train: 'Tezgam', biomes: ['punjab-fields', 'mustard', 'urban'], sights: [{ at: 0.85, landmark: 'minar-pakistan', label: 'Lahore rises: Minar-e-Pakistan' }] }],
  ['lahore', 'muridke', 'mainline', ['Shahdara'], { train: 'Green Line', biomes: ['urban', 'rice'], sights: [{ at: 0.1, landmark: 'badshahi', label: 'Farewell to Lahore\'s Badshahi Mosque' }, { at: 0.3, piece: 'bridge', label: 'Crossing the Ravi at Shahdara' }] }],
  ['muridke', 'kamoke', 'mainline', [], { train: 'Green Line', biomes: ['rice'] }],
  ['kamoke', 'gujranwala', 'mainline', [], { train: 'Green Line', biomes: ['rice', 'punjab-fields'] }],
  ['gujranwala', 'gujrat', 'mainline', ['Wazirabad'], { train: 'Green Line', biomes: ['punjab-fields', 'mustard', 'punjab-fields'], sights: [{ at: 0.55, piece: 'bridge', label: 'Crossing the Chenab beyond Wazirabad' }] }],
  ['gujrat', 'jhelum', 'mainline', ['Lala Musa', 'Kharian'], { train: 'Green Line', biomes: ['punjab-fields', 'salt-range'], sights: [{ at: 0.85, piece: 'bridge', label: 'Crossing the River Jhelum' }] }],
  ['jhelum', 'rawalpindi', 'mainline', ['Dina', 'Gujar Khan'], { train: 'Green Line', biomes: ['salt-range', 'potohar'], sights: [{ at: 0.25, landmark: 'rohtas-fort', label: 'Rohtas Fort, Sher Shah Suri\'s great walls' }] }],
  ['rawalpindi', 'wah', 'mainline', ['Golra Sharif', 'Taxila'], { train: 'Khyber Mail', biomes: ['potohar', 'margalla', 'potohar'], sights: [{ at: 0.5, label: 'Passing Taxila, ancient city of Gandhara' }] }],
  ['wah', 'peshawar', 'mainline', ['Attock', 'Nowshera'], { train: 'Khyber Mail', biomes: ['potohar', 'kp-valley'], sights: [{ at: 0.35, piece: 'bridge', label: 'The old Attock Bridge over the Indus' }, { at: 0.9, landmark: 'islamia-college', label: 'Peshawar ahead: Islamia College' }] }],
  // ---- branches ----
  ['hyderabad', 'mirpurkhas', 'branch', ['Tando Jam'], { biomes: ['sindh-plains', 'thar'] }],
  ['sukkur', 'larkana', 'branch', ['Habib Kot'], { biomes: ['indus', 'rice'], sights: [{ at: 0.7, landmark: 'mohenjo-daro', label: 'Towards Mohenjo-daro' }] }],
  ['larkana', 'jacobabad', 'branch', [], { biomes: ['rice', 'sindh-plains'] }],
  ['jacobabad', 'quetta', 'mainline', ['Sibi', 'Mach', 'Kolpur'], { train: 'Jaffar Express', biomes: ['sindh-plains', 'bolan', 'balochistan'], sights: [{ at: 0.45, piece: 'tunnel', label: 'Climbing the Bolan Pass, tunnel after tunnel' }, { at: 0.85, landmark: 'hanna-lake', label: 'Quetta\'s mountains open up' }] }],
  ['quetta', 'khuzdar', 'imagined', ['Kalat', 'Surab'], { biomes: ['balochistan', 'bolan', 'balochistan'], unlock: { postcards: 6 }, note: 'An imagined mountain line along the Kalat plateau.' }],
  ['khuzdar', 'turbat', 'imagined', ['Awaran', 'Hoshab'], { biomes: ['balochistan', 'makran'], unlock: { postcards: 10 }, note: 'An imagined desert line across Makran.' }],
  ['jacobabad', 'dgkhan', 'mainline', ['Kashmore', 'Rajanpur'], { biomes: ['sindh-plains', 'indus', 'salt-range'] }],
  ['dgkhan', 'muzaffargarh', 'mainline', ['Kot Addu'], { biomes: ['salt-range', 'indus', 'punjab-fields'], sights: [{ at: 0.4, landmark: 'fort-munro', label: 'The Sulaiman hills and Fort Munro' }] }],
  ['muzaffargarh', 'multan', 'branch', [], { biomes: ['indus', 'cotton'], sights: [{ at: 0.4, piece: 'bridge', label: 'Crossing the Chenab' }] }],
  ['dgkhan', 'dikhan', 'imagined', ['Taunsa', 'Darya Khan'], { biomes: ['salt-range', 'indus'], unlock: { postcards: 4 }, sights: [{ at: 0.75, landmark: 'indus-bridge', label: 'Crossing the braided Indus to Dera' }], note: 'The final Indus crossing to D.I. Khan is imagined.' }],
  ['dikhan', 'kohat', 'imagined', ['Bannu'], { biomes: ['indus', 'kp-valley'], unlock: { postcards: 5 } }],
  ['rawalpindi', 'islamabad', 'branch', ['Margalla'], { biomes: ['potohar', 'margalla'], sights: [{ at: 0.7, landmark: 'faisal-mosque', label: 'Faisal Mosque beneath the Margallas' }] }],
  ['islamabad', 'abbottabad', 'imagined', ['Taxila', 'Havelian'], { biomes: ['margalla', 'hazara'], unlock: { postcards: 3 }, sights: [{ at: 0.6, piece: 'tunnel', label: 'Into the Hazara hills' }], note: 'Real rails stop at Havelian; the climb to Abbottabad is imagined.' }],
  ['peshawar', 'mardan', 'heritage', ['Nowshera', 'Risalpur'], { biomes: ['kp-valley'], sights: [{ at: 0.7, landmark: 'takht-i-bahi', label: 'Takht-i-Bahi on its hilltop' }] }],
  ['rawalpindi', 'kohat', 'heritage', ['Jand', 'Khushalgarh'], { biomes: ['potohar', 'kp-valley'], sights: [{ at: 0.5, piece: 'bridge', label: 'The Khushalgarh bridge over the Indus' }, { at: 0.85, landmark: 'kohat-tunnel', label: 'Through the Kohat Pass' }] }],
  ['rawalpindi', 'chakwal', 'heritage', ['Mandra'], { biomes: ['potohar', 'salt-range'], sights: [{ at: 0.8, landmark: 'katas-raj', label: 'The Salt Range and Katas Raj' }] }],
  ['gujranwala', 'sialkot', 'branch', ['Wazirabad'], { biomes: ['punjab-fields', 'mustard'] }],
  ['sialkot', 'daska', 'imagined', [], { biomes: ['mustard'], note: 'An imagined spur.' }],
  ['daska', 'gujranwala', 'imagined', [], { biomes: ['mustard', 'punjab-fields'] }],
  ['gujranwala', 'hafizabad', 'branch', ['Wazirabad'], { biomes: ['punjab-fields', 'rice'] }],
  ['hafizabad', 'faisalabad', 'branch', ['Sangla Hill'], { biomes: ['rice', 'punjab-fields', 'industrial'] }],
  ['gujrat', 'mandibahauddin', 'branch', ['Lala Musa'], { biomes: ['punjab-fields'], sights: [{ at: 0.7, landmark: 'barrage', label: 'Canals from the Rasul Barrage' }] }],
  ['mandibahauddin', 'sargodha', 'branch', ['Malakwal'], { biomes: ['punjab-fields', 'citrus'] }],
  ['sargodha', 'chiniot', 'branch', [], { biomes: ['citrus', 'punjab-fields'] }],
  ['chiniot', 'faisalabad', 'branch', [], { biomes: ['punjab-fields', 'industrial'], sights: [{ at: 0.2, piece: 'bridge', label: 'Crossing the Chenab at Chiniot' }] }],
  ['chiniot', 'jhang', 'branch', [], { biomes: ['punjab-fields'] }],
  ['jhang', 'khanewal', 'branch', ['Shorkot'], { biomes: ['punjab-fields', 'cotton'] }],
  ['faisalabad', 'gojra', 'branch', [], { biomes: ['industrial', 'punjab-fields'] }],
  ['gojra', 'khanewal', 'branch', ['Toba Tek Singh', 'Shorkot'], { biomes: ['punjab-fields', 'cotton'] }],
  ['faisalabad', 'jaranwala', 'branch', [], { biomes: ['industrial', 'punjab-fields'] }],
  ['jaranwala', 'sheikhupura', 'branch', ['Sangla Hill'], { biomes: ['punjab-fields', 'rice'] }],
  ['sheikhupura', 'lahore', 'branch', ['Shahdara'], { biomes: ['rice', 'urban'], sights: [{ at: 0.2, landmark: 'hiran-minar', label: 'Hiran Minar in its still water' }] }],
  ['lahore', 'kasur', 'branch', ['Raiwind'], { biomes: ['urban', 'mustard'] }],
  ['kasur', 'pakpattan', 'branch', [], { biomes: ['mustard', 'punjab-fields'] }],
  ['pakpattan', 'vehari', 'branch', [], { biomes: ['punjab-fields', 'cotton'] }],
  ['vehari', 'multan', 'branch', ['Lodhran'], { biomes: ['cotton'] }],
  ['bahawalpur', 'bahawalnagar', 'branch', ['Samasata', 'Haroonabad'], { biomes: ['cholistan', 'punjab-fields'], sights: [{ at: 0.6, landmark: 'fort-abbas', label: 'Fort Abbas guards the Cholistan edge' }] }],
  ['bahawalnagar', 'pakpattan', 'imagined', [], { biomes: ['punjab-fields'], note: 'An imagined link across the Sutlej.' }],
  ['karachi', 'turbat', 'imagined', ['Ormara', 'Pasni'], { biomes: ['coast', 'makran'], unlock: { postcards: 15 }, note: 'An imagined coastal line along the Makran shore.' }],
];

const LIVERY: Record<RouteDef['kind'], RouteDef['train']['livery']> = { mainline: 'green', branch: 'blue', heritage: 'heritage', imagined: 'maroon' };

function haversine(a: string, b: string) {
  const A = CITY[a], B = CITY[b];
  const R = 6371, toR = Math.PI / 180;
  const dLat = (B.lat - A.lat) * toR, dLon = (B.lon - A.lon) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * toR) * Math.cos(B.lat * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---- Demo network: express services linking the 10 playable cities. Each one
// follows the real line through the intermediate stations (mapPath), which
// are shown on the map but not yet playable.
const DEMO_EDGES: (Edge & { 5?: string[] })[] = [
  [...EDGES.find((e) => e[0] === 'karachi' && e[1] === 'hyderabad')!.slice(0, 5), ['karachi', 'hyderabad']] as never,
  ['hyderabad', 'sukkur', 'mainline', ['Tando Adam', 'Nawabshah', 'Rohri'], { train: 'Khyber Mail', biomes: ['sindh-plains', 'cotton', 'indus'], sights: [{ at: 0.3, landmark: 'windcatchers', label: 'Passing Tando Adam and its cotton gins' }, { at: 0.55, label: 'Nawabshah, the date-palm heart of Sindh' }, { at: 0.88, landmark: 'lansdowne-bridge', label: 'The iron spans of Sukkur over the Indus' }] }, ['hyderabad', 'tandoadam', 'sukkur']] as never,
  ['sukkur', 'quetta', 'mainline', ['Jacobabad', 'Sibi', 'Mach', 'Kolpur'], { train: 'Jaffar Express', biomes: ['indus', 'sindh-plains', 'bolan', 'balochistan'], sights: [{ at: 0.2, landmark: 'jacobabad-clock', label: 'Jacobabad, one of the hottest towns on Earth' }, { at: 0.55, piece: 'tunnel', label: 'Climbing the Bolan Pass, tunnel after tunnel' }, { at: 0.86, landmark: 'hanna-lake', label: "Quetta's mountains open up" }] }, ['sukkur', 'larkana', 'jacobabad', 'quetta']] as never,
  ['sukkur', 'multan', 'mainline', ['Sadiqabad', 'Rahim Yar Khan', 'Khanpur', 'Bahawalpur'], { train: 'Tezgam', biomes: ['indus', 'cotton', 'cholistan', 'cotton'], sights: [{ at: 0.22, landmark: 'bhong-mosque', label: 'The gold domes of Bhong near Sadiqabad' }, { at: 0.5, landmark: 'derawar-fort', label: 'Far across the Cholistan: Derawar Fort' }, { at: 0.75, piece: 'bridge', label: 'Crossing the Sutlej at Adamwahan' }, { at: 0.92, landmark: 'shah-rukn-e-alam', label: "Multan's shrines catch the light" }] }, ['sukkur', 'sadiqabad', 'rahimyarkhan', 'khanpur', 'bahawalpur', 'multan']] as never,
  ['multan', 'lahore', 'mainline', ['Khanewal', 'Sahiwal', 'Okara', 'Raiwind'], { train: 'Tezgam', biomes: ['cotton', 'punjab-fields', 'mustard', 'urban'], sights: [{ at: 0.4, landmark: 'harappa', label: 'Near Sahiwal: Harappa, 4,500 years old' }, { at: 0.88, landmark: 'minar-pakistan', label: 'Lahore rises: Minar-e-Pakistan' }] }, ['multan', 'khanewal', 'sahiwal', 'okara', 'lahore']] as never,
  ['lahore', 'rawalpindi', 'mainline', ['Gujranwala', 'Wazirabad', 'Gujrat', 'Jhelum'], { train: 'Green Line', biomes: ['urban', 'rice', 'punjab-fields', 'salt-range', 'potohar'], sights: [{ at: 0.08, landmark: 'badshahi', label: "Farewell to Lahore's Badshahi Mosque" }, { at: 0.4, piece: 'bridge', label: 'Crossing the Chenab beyond Wazirabad' }, { at: 0.7, landmark: 'rohtas-fort', label: "Rohtas Fort, Sher Shah Suri's great walls" }] }, ['lahore', 'muridke', 'kamoke', 'gujranwala', 'gujrat', 'jhelum', 'rawalpindi']] as never,
  [...EDGES.find((e) => e[0] === 'rawalpindi' && e[1] === 'islamabad')!.slice(0, 5), ['rawalpindi', 'islamabad']] as never,
  [...EDGES.find((e) => e[0] === 'islamabad' && e[1] === 'abbottabad')!.slice(0, 5), ['islamabad', 'abbottabad']] as never,
  ['rawalpindi', 'peshawar', 'mainline', ['Taxila', 'Attock', 'Nowshera'], { train: 'Khyber Mail', biomes: ['potohar', 'margalla', 'kp-valley'], sights: [{ at: 0.25, landmark: 'wah-gardens', label: 'The Mughal gardens of Wah' }, { at: 0.5, piece: 'bridge', label: 'The old Attock Bridge over the Indus' }, { at: 0.9, landmark: 'islamia-college', label: 'Peshawar ahead: Islamia College' }] }, ['rawalpindi', 'wah', 'peshawar']] as never,
];

function buildRoute([a, b, kind, via, extra, mapPath]: [string, string, RouteDef['kind'], string[], Edge[4], string[]?]): RouteDef {
  const path = mapPath ?? [a, b];
  let km = 0;
  for (let i = 0; i + 1 < path.length; i++) km += haversine(path[i], path[i + 1]);
  km = Math.round(km * 1.22);
  const speed = kind === 'mainline' ? 75 : kind === 'branch' ? 50 : 40;
  const biomes = extra?.biomes ?? Array.from(new Set([CITY_BIOME[a], CITY_BIOME[b]]));
  const sights: Sight[] = extra?.sights ?? [];
  return {
    id: `${a}--${b}`,
    a, b, kind, via, km,
    minutes: Math.max(20, Math.round((km / speed) * 60)),
    biomes,
    sights,
    unlock: { requiresSolvedAt: true, ...(extra?.unlock ?? {}) },
    train: { livery: LIVERY[kind], cars: kind === 'mainline' ? 4 : kind === 'branch' ? 3 : 2, name: extra?.train ?? (kind === 'imagined' ? 'Window Seat Special' : kind === 'heritage' ? 'Heritage Shuttle' : kind === 'branch' ? 'Branch Passenger' : 'Window Seat Express') },
    note: extra?.note ?? (kind === 'imagined' ? 'This route exists only in the world of Window Seat.' : kind === 'heritage' ? 'A closed line, revived for Window Seat as a heritage route.' : undefined),
    mapPath: path,
  };
}

/** Every line in the full network (drawn on the map). */
export const ALL_ROUTES: RouteDef[] = EDGES.map((e) => buildRoute([e[0], e[1], e[2], e[3], e[4]]));
/** Lines that can actually be travelled in this build. */
export const ROUTES: RouteDef[] = DEMO ? DEMO_EDGES.map((e) => buildRoute(e as never)) : ALL_ROUTES;

export function routesFrom(city: string) {
  return ROUTES.filter((r) => r.a === city || r.b === city);
}
export function other(r: RouteDef, city: string) {
  return r.a === city ? r.b : r.a;
}
export function findRoute(a: string, b: string) {
  return ROUTES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
}

/** Biome sequence for travelling from `from` along route r (reversed if needed). */
export function orientedBiomes(r: RouteDef, from: string): Biome[] {
  return r.a === from ? r.biomes : [...r.biomes].reverse();
}
export function orientedSights(r: RouteDef, from: string): Sight[] {
  return r.a === from ? r.sights : r.sights.map((s) => ({ ...s, at: 1 - s.at })).sort((x, y) => x.at - y.at);
}

/** Real line orders, used by the "arrange the stations" puzzle. */
export const LINES: { name: string; stops: string[] }[] = [
  { name: 'Main Line (south)', stops: ['karachi', 'hyderabad', 'tandoadam', 'sukkur', 'sadiqabad', 'rahimyarkhan', 'khanpur', 'bahawalpur', 'multan'] },
  { name: 'Main Line (Punjab)', stops: ['multan', 'khanewal', 'sahiwal', 'okara', 'lahore', 'muridke', 'kamoke', 'gujranwala', 'gujrat', 'jhelum', 'rawalpindi', 'wah', 'peshawar'] },
  { name: 'Sindh & Bolan', stops: ['sukkur', 'larkana', 'jacobabad', 'quetta'] },
  { name: 'Indus line', stops: ['jacobabad', 'dgkhan', 'muzaffargarh', 'multan'] },
  { name: 'Chenab country', stops: ['gujrat', 'mandibahauddin', 'sargodha', 'chiniot', 'faisalabad', 'gojra', 'khanewal'] },
  { name: 'Kasur–Pakpattan line', stops: ['lahore', 'kasur', 'pakpattan', 'vehari', 'multan'] },
];
