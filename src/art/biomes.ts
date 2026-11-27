import { P, Color, mix, shade, rng, periodicNoise, cached } from './pixel';
import { drawFar, drawHouses, drawTree } from './scenery';
import type { Biome, FarKind, HouseKind, TreeKind, TimeOfDay, Weather } from '../data/types';
import { SkyDef } from './palette';

// ---------------------------------------------------------------------------
// Seamlessly tiling travel landscapes. Each biome provides a far, mid and
// ground layer (640px wide tiles) that scroll at different speeds.
// Travel view is 480x270: far base y=170, mid base y=196, rail top y=222.
// ---------------------------------------------------------------------------

export const TILE_W = 640;
export const TRAVEL_H = 270;
export const RAIL_Y = 222;

interface BiomeSpec {
  far: FarKind[];
  trees: TreeKind[];
  treeEvery: number;
  houses?: HouseKind;
  houseChance: number;
  ground: [Color, Color];
  field?: 'rows' | 'mustard' | 'cotton' | 'paddy' | 'sand' | 'rock' | 'orchard';
  extras: ('camel' | 'buffalo' | 'kiln' | 'tubewell' | 'boat' | 'poles' | 'goats')[];
  label: string;
}

export const BIOMES: Record<Biome, BiomeSpec> = {
  coast: { far: ['sea', 'skyline'], trees: ['palm', 'neem'], treeEvery: 70, houses: 'old-city', houseChance: 0.5, ground: ['#c9b48a', '#b39c72'], field: 'sand', extras: ['poles', 'boat'], label: 'Coastal Sindh' },
  urban: { far: ['skyline'], trees: ['neem', 'sheesham'], treeEvery: 90, houses: 'old-city', houseChance: 0.9, ground: ['#9a948a', '#857f76'], extras: ['poles'], label: 'City outskirts' },
  industrial: { far: ['chimneys'], trees: ['kikar', 'neem'], treeEvery: 100, houses: 'modern', houseChance: 0.4, ground: ['#a8957a', '#8f7d64'], extras: ['kiln', 'poles'], label: 'Mills and factories' },
  'sindh-plains': { far: ['plains'], trees: ['kikar', 'neem', 'date-palm'], treeEvery: 60, houses: 'sindhi', houseChance: 0.3, ground: ['#b9a26c', '#a48d58'], field: 'rows', extras: ['buffalo', 'poles'], label: 'Plains of Sindh' },
  indus: { far: ['river', 'plains'], trees: ['date-palm', 'kikar'], treeEvery: 70, houses: 'sindhi', houseChance: 0.2, ground: ['#a8a06a', '#93895a'], field: 'rows', extras: ['boat', 'buffalo'], label: 'The Indus' },
  'punjab-fields': { far: ['plains'], trees: ['sheesham', 'neem', 'kikar'], treeEvery: 55, houses: 'punjab', houseChance: 0.3, ground: ['#7ea64f', '#6a9142'], field: 'rows', extras: ['tubewell', 'kiln', 'buffalo', 'poles'], label: 'Punjab farmland' },
  mustard: { far: ['plains'], trees: ['sheesham', 'banyan'], treeEvery: 60, houses: 'punjab', houseChance: 0.25, ground: ['#e3c23a', '#c9a62a'], field: 'mustard', extras: ['tubewell', 'poles'], label: 'Mustard fields' },
  citrus: { far: ['plains'], trees: ['orange', 'sheesham'], treeEvery: 26, houses: 'punjab', houseChance: 0.15, ground: ['#7a9a4a', '#668640'], field: 'orchard', extras: ['tubewell'], label: 'Kinnow orchards' },
  cholistan: { far: ['dunes'], trees: ['kikar', 'shrub'], treeEvery: 110, houses: 'sindhi', houseChance: 0.08, ground: ['#e2c08a', '#cfaa72'], field: 'sand', extras: ['camel', 'goats'], label: 'Cholistan Desert' },
  thar: { far: ['dunes', 'plains'], trees: ['kikar', 'shrub'], treeEvery: 80, houses: 'sindhi', houseChance: 0.1, ground: ['#d8b880', '#c3a26a'], field: 'sand', extras: ['camel', 'goats'], label: 'Edge of the Thar' },
  'salt-range': { far: ['salt-range'], trees: ['kikar', 'shrub'], treeEvery: 60, houses: 'punjab', houseChance: 0.12, ground: ['#b09a7a', '#9a8466'], field: 'rock', extras: ['goats'], label: 'The Salt Range' },
  potohar: { far: ['hills'], trees: ['kikar', 'sheesham', 'shrub'], treeEvery: 50, houses: 'punjab', houseChance: 0.15, ground: ['#a49a6a', '#8f855a'], field: 'rock', extras: ['goats', 'poles'], label: 'Potohar plateau' },
  margalla: { far: ['margalla'], trees: ['pine', 'sheesham', 'jacaranda'], treeEvery: 34, houses: 'modern', houseChance: 0.15, ground: ['#6f9a52', '#5d8646'], extras: ['poles'], label: 'Margalla foothills' },
  hazara: { far: ['snowpeaks', 'hills'], trees: ['pine', 'pine', 'chinar'], treeEvery: 22, houses: 'hill', houseChance: 0.2, ground: ['#5f8a4a', '#4f7a3e'], extras: ['goats'], label: 'Hazara hills' },
  'kp-valley': { far: ['mountains'], trees: ['poplar', 'chinar', 'sheesham'], treeEvery: 36, houses: 'frontier', houseChance: 0.3, ground: ['#7f9a52', '#6a8644'], field: 'rows', extras: ['buffalo', 'poles'], label: 'Valleys of Khyber Pakhtunkhwa' },
  balochistan: { far: ['mountains', 'rocky'], trees: ['shrub', 'poplar'], treeEvery: 90, houses: 'baloch', houseChance: 0.15, ground: ['#b8a07a', '#a28a66'], field: 'rock', extras: ['goats', 'camel'], label: 'Balochistan highlands' },
  bolan: { far: ['rocky', 'rocky'], trees: ['shrub'], treeEvery: 120, houseChance: 0, ground: ['#a8906c', '#927a58'], field: 'rock', extras: ['goats'], label: 'The Bolan Pass' },
  makran: { far: ['rocky', 'dunes'], trees: ['date-palm', 'date-palm', 'kikar'], treeEvery: 46, houses: 'baloch', houseChance: 0.1, ground: ['#d6b880', '#c0a06a'], field: 'sand', extras: ['camel'], label: 'Makran' },
  cotton: { far: ['plains'], trees: ['kikar', 'sheesham'], treeEvery: 70, houses: 'punjab', houseChance: 0.2, ground: ['#6f8f4a', '#5e7d3e'], field: 'cotton', extras: ['tubewell', 'buffalo'], label: 'Cotton country' },
  rice: { far: ['plains'], trees: ['sheesham', 'neem'], treeEvery: 60, houses: 'punjab', houseChance: 0.25, ground: ['#5fae4a', '#4f9a3e'], field: 'paddy', extras: ['tubewell', 'buffalo'], label: 'Rice paddies' },
};

export interface BiomeLayers { far: HTMLCanvasElement; mid: HTMLCanvasElement; ground: HTMLCanvasElement; fore: HTMLCanvasElement }

export function biomeLayers(b: Biome, tod: TimeOfDay, weather: Weather, sky: SkyDef): BiomeLayers {
  return {
    far: cached(`bf:${b}:${tod}:${weather}`, () => farLayer(b, sky, weather)),
    mid: cached(`bm:${b}:${tod}:${weather}`, () => midLayer(b, sky, tod === 'night')),
    ground: cached(`bg:${b}:${tod}:${weather}`, () => groundLayer(b, sky)),
    fore: cached(`bfo:${b}:${tod}:${weather}`, () => foreLayer(b, sky)),
  };
}

function farLayer(b: Biome, sky: SkyDef, w: Weather): P {
  const spec = BIOMES[b];
  const p = new P(TILE_W, TRAVEL_H);
  spec.far.forEach((k, i) => drawFar(p, k, 176 - i * 3, { sky: sky.horizon, far: sky.far, seed: 1000 + i * 77 + b.length * 13, snow: w === 'snow' }));
  p.light(sky.light, sky.add);
  return p;
}

function midLayer(b: Biome, sky: SkyDef, night: boolean): P {
  const spec = BIOMES[b];
  const p = new P(TILE_W, TRAVEL_H);
  const r = rng(b.length * 101 + 7);
  const base = 198;
  // distant ground band
  p.rect(0, base - 4, TILE_W, TRAVEL_H - base + 4, mix(spec.ground[0], sky.horizon, 0.35));
  if (spec.houses) {
    for (let x = 0; x < TILE_W; x += 120) if (r.chance(spec.houseChance)) drawHouses(p, spec.houses, x + r.int(0, 30), x + r.int(50, 100), base, r.int(1, 9999), undefined, night);
  }
  for (let x = r.int(0, 20); x < TILE_W - 10; x += spec.treeEvery + r.int(-10, 14)) {
    drawTree(p, r.pick(spec.trees), x, base + r.int(0, 3), r.int(18, 34), r.int(1, 9999));
  }
  for (const e of spec.extras) {
    const x = r.int(30, TILE_W - 60);
    switch (e) {
      case 'kiln':
        p.rect(x, base - 46, 6, 46, '#9a5a3a'); p.rect(x - 1, base - 48, 8, 2, '#6a3a2a'); p.rect(x - 14, base - 8, 34, 8, '#b2704c');
        break;
      case 'tubewell':
        p.rect(x, base - 10, 12, 10, '#d8c8a8'); p.rect(x - 2, base - 12, 16, 2, '#a89878'); p.rect(x + 12, base - 3, 10, 3, '#6fa8c8');
        break;
      case 'camel':
        animal(p, x, base, '#c49a62', 'camel'); animal(p, x + 22, base + 1, '#b88e58', 'camel');
        break;
      case 'buffalo':
        animal(p, x, base + 2, '#3a3438', 'buffalo'); animal(p, x + 16, base + 3, '#2e2a2e', 'buffalo');
        break;
      case 'goats':
        for (let i = 0; i < 4; i++) animal(p, x + i * 7, base + r.int(0, 3), r.pick(['#efe9dc', '#3a3438', '#8a6a4a']), 'goat');
        break;
      case 'boat':
        p.poly([[x, base - 4], [x + 20, base - 4], [x + 16, base], [x + 4, base]], '#7a5a3a'); p.vl(x + 10, base - 18, base - 4, '#5a3e2a'); p.poly([[x + 11, base - 18], [x + 19, base - 7], [x + 11, base - 7]], '#efe2c4');
        break;
      case 'poles':
        break;
    }
  }
  p.light(sky.light, sky.add);
  return p;
}

function animal(p: P, x: number, y: number, c: Color, kind: 'camel' | 'buffalo' | 'goat') {
  if (kind === 'camel') {
    p.rect(x, y - 12, 12, 5, c); p.dome(x + 5, y - 12, 3, c); p.rect(x + 11, y - 18, 2, 8, c); p.rect(x + 11, y - 19, 4, 2, c);
    for (const lx of [x + 1, x + 4, x + 8, x + 10]) p.vl(lx, y - 7, y, shade(c, -0.15));
  } else if (kind === 'buffalo') {
    p.rect(x, y - 8, 12, 5, c); p.rect(x + 11, y - 9, 4, 4, c); p.px(x + 15, y - 10, '#d8d0c0'); p.px(x + 11, y - 10, '#d8d0c0');
    for (const lx of [x + 1, x + 3, x + 8, x + 10]) p.vl(lx, y - 3, y, c);
  } else {
    p.rect(x, y - 5, 5, 3, c); p.rect(x + 4, y - 7, 2, 3, c); for (const lx of [x, x + 4]) p.vl(lx, y - 2, y, c);
  }
}

function groundLayer(b: Biome, sky: SkyDef): P {
  const spec = BIOMES[b];
  const p = new P(TILE_W, TRAVEL_H);
  const top = 202;
  const [g1, g2] = spec.ground;
  p.rect(0, top, TILE_W, TRAVEL_H - top, g1);
  const r = rng(b.length * 31 + 3);
  // field texture between horizon and track
  for (let y = top; y < RAIL_Y - 6; y++) {
    switch (spec.field) {
      case 'rows': for (let x = (y % 2) * 3; x < TILE_W; x += 6) p.px(x, y, g2); break;
      case 'mustard': for (let x = (y % 2) * 2; x < TILE_W; x += 4) p.px(x, y, r.chance(0.5) ? '#f6dc5a' : '#9aae3a'); break;
      case 'cotton': for (let x = (y % 2) * 2; x < TILE_W; x += 4) { p.px(x, y, g2); if (r.chance(0.35)) p.px(x + 1, y, '#f6f3ea'); } break;
      case 'paddy': for (let x = 0; x < TILE_W; x += 3) p.px(x, y, (x + y) % 9 === 0 ? '#bfe4ea' : g2); break;
      case 'sand': if (y % 3 === 0) for (let x = (y * 7) % 11; x < TILE_W; x += 11) p.hl(x, x + 3, y, g2); break;
      case 'rock': if (r.chance(0.6)) for (let x = r.int(0, 20); x < TILE_W; x += r.int(18, 40)) p.rect(x, y, r.int(2, 5), 2, g2); break;
      case 'orchard': for (let x = (y % 2) * 3; x < TILE_W; x += 6) p.px(x, y, g2); break;
      default: for (let x = (y % 3); x < TILE_W; x += 7) p.px(x, y, g2);
    }
  }
  // field boundary paths (seamless: multiples of TILE_W/8)
  for (let x = 0; x < TILE_W; x += 80) p.line(x, top, x + 20, RAIL_Y - 7, shade(g1, -0.15));
  // ballast + sleepers + rails
  p.rect(0, RAIL_Y - 6, TILE_W, 18, '#6f6a6e');
  for (let i = 0; i < TILE_W * 2; i++) p.px(r.int(0, TILE_W), r.int(RAIL_Y - 6, RAIL_Y + 11), r.chance(0.5) ? '#8a858a' : '#575257');
  for (let x = 0; x < TILE_W; x += 8) p.rect(x, RAIL_Y + 1, 5, 4, '#4f3f36');
  p.rect(0, RAIL_Y, TILE_W, 2, '#9ea3ab');
  p.hl(0, TILE_W, RAIL_Y, '#dfe3e8');
  p.rect(0, RAIL_Y + 12, TILE_W, TRAVEL_H - RAIL_Y - 12, shade(g1, -0.1));
  for (let y = RAIL_Y + 13; y < TRAVEL_H; y += 2) for (let x = (y * 5) % 9; x < TILE_W; x += 9) p.px(x, y, g2);
  p.light(sky.light, sky.add);
  return p;
}

function foreLayer(b: Biome, sky: SkyDef): P {
  const spec = BIOMES[b];
  const p = new P(TILE_W, TRAVEL_H);
  // telegraph poles + grass tufts rushing past in the foreground
  const pc = '#3d3440';
  for (let x = 40; x < TILE_W; x += 160) {
    p.rect(x, 150, 4, 120, pc);
    p.rect(x - 8, 158, 20, 3, pc);
    p.rect(x - 6, 168, 16, 3, pc);
  }
  const n = periodicNoise(b.length * 17, TILE_W, 3);
  const gc = shade(spec.ground[0], -0.3);
  p.ridge(0, TILE_W, TRAVEL_H, (x) => 8 + n(x) * 6, gc, shade(gc, 0.15));
  const r = rng(b.length);
  for (let i = 0; i < 40; i++) { const x = r.int(0, TILE_W); p.vl(x, TRAVEL_H - 16 - r.int(0, 6), TRAVEL_H - 8, gc); }
  p.light(sky.light, sky.add);
  return p;
}

export function biomeLabel(b: Biome) {
  return BIOMES[b].label;
}
