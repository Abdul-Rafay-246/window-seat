export type Region = 'Sindh' | 'Punjab' | 'Khyber Pakhtunkhwa' | 'Balochistan' | 'Islamabad';
export type TimeOfDay = 'sunrise' | 'morning' | 'afternoon' | 'sunset' | 'night';
export type Weather = 'clear' | 'clouds' | 'rain' | 'fog' | 'snow' | 'dust';
export type Particle = 'petals' | 'leaves' | 'blossom' | 'dust' | 'pollen' | 'fireflies' | 'cotton' | 'none';

export type StationStyle =
  | 'colonial-red' | 'colonial-cream' | 'mughal' | 'modern' | 'hill' | 'frontier'
  | 'desert' | 'sindhi' | 'baloch' | 'blue-tile' | 'brick';

export type FarKind =
  | 'sea' | 'skyline' | 'hills' | 'mountains' | 'snowpeaks' | 'dunes' | 'plains'
  | 'rocky' | 'margalla' | 'salt-range' | 'river' | 'chimneys';

export type TreeKind =
  | 'palm' | 'date-palm' | 'neem' | 'banyan' | 'pine' | 'poplar' | 'kikar' | 'bougainvillea'
  | 'jacaranda' | 'orange' | 'mango' | 'chinar' | 'sheesham' | 'amaltas' | 'shrub' | 'cypress';

export type HouseKind = 'sindhi' | 'punjab' | 'frontier' | 'hill' | 'baloch' | 'modern' | 'old-city' | 'colonial';
export type Stall = 'vending' | 'chai' | 'fruit' | 'books' | 'cooler' | 'kulfi';
export type Critter = 'cat' | 'crows' | 'pigeons' | 'sparrows' | 'goat' | 'dog' | 'parrots';

export interface LandmarkPlacement { id: string; x: number; s?: number }

export interface CityScene {
  style: StationStyle;
  tod: TimeOfDay;
  weather: Weather[];
  particles: Particle;
  far: FarKind[];
  landmarks: LandmarkPlacement[];
  trees: TreeKind[];
  houses: HouseKind;
  stall: Stall;
  critter: Critter;
  accent: string;
}

export interface Look {
  g: 'm' | 'f';
  age?: 'child' | 'young' | 'adult' | 'elder';
  skin?: number; // 0..4
  hair?: 'short' | 'side' | 'long' | 'bun' | 'braid' | 'curly' | 'bald' | 'messy';
  hairC?: string;
  hat?: 'none' | 'jinnah' | 'pakol' | 'sindhi' | 'turban' | 'dupatta' | 'hijab' | 'cap' | 'beanie' | 'straw' | 'chitrali';
  hatC?: string;
  top?: 'kameez' | 'kurta' | 'shirt' | 'jacket' | 'sweater' | 'uniform' | 'frock';
  topC?: string;
  vest?: string; // waistcoat colour
  shawl?: string;
  bot?: 'shalwar' | 'trousers' | 'jeans' | 'skirt';
  botC?: string;
  acc?: 'books' | 'bag' | 'stick' | 'net' | 'pot' | 'camera' | 'tea' | 'map' | 'umbrella' | 'flowers' | 'kite'
      | 'basket' | 'briefcase' | 'rabab' | 'ball' | 'lantern' | 'paper' | 'bat' | 'hockey' | 'none' | 'fruit' | 'ajrak' | 'backpack';
  beard?: 'none' | 'mustache' | 'beard' | 'white';
  glasses?: boolean;
  pattern?: string; // embroidery/print colour on top
}

export interface Character {
  name: string;
  role: string;
  look: Look;
  bio: string;
  lines: { hello: string; ask: string; win: string; lose: string; bye: string };
}

export type PuzzleSpec =
  | { type: 'wordle'; category: WordCategory }
  | { type: 'landmark'; id?: string }
  | { type: 'clues' }
  | { type: 'rail'; variant: 'tracks' | 'order' | 'timetable' };

export type WordCategory = 'food' | 'culture' | 'geography' | 'urdu' | 'railway' | 'nature' | 'crafts';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export interface CityDef {
  id: string;
  name: string;
  urdu: string;
  region: Region;
  lat: number;
  lon: number;
  caption: string;
  description: string;
  quote: string;
  clues: [string, string, string];
  landmarkName: string;
  scene: CityScene;
  character: Character;
  puzzle: PuzzleSpec;
  souvenir: string; // item id
  decor: string; // item id
  rarity: Rarity;
  featured?: boolean;
  imagined?: string; // world-building note if the station is fictionalised
}

export type Biome =
  | 'coast' | 'urban' | 'industrial' | 'sindh-plains' | 'indus' | 'punjab-fields' | 'mustard'
  | 'citrus' | 'cholistan' | 'thar' | 'salt-range' | 'potohar' | 'margalla' | 'hazara'
  | 'kp-valley' | 'balochistan' | 'bolan' | 'makran' | 'cotton' | 'rice';

export interface Sight { at: number; landmark?: string; piece?: 'bridge' | 'tunnel' | 'station'; label: string }

export interface RouteDef {
  id: string;
  a: string;
  b: string;
  kind: 'mainline' | 'branch' | 'heritage' | 'imagined';
  via: string[];
  km: number;
  minutes: number;
  biomes: Biome[];
  sights: Sight[];
  unlock: { requiresSolvedAt?: boolean; postcards?: number };
  train: { livery: 'green' | 'blue' | 'maroon' | 'heritage'; cars: number; name: string };
  note?: string;
  mapPath?: string[];
}
