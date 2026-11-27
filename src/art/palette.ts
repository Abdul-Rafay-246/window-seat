import type { StationStyle, TimeOfDay, Weather } from '../data/types';
import { mix } from './pixel';

export interface SkyDef {
  stops: string[];
  horizon: string;
  sun: string | null;
  moon: boolean;
  light: [number, number, number];
  add: [number, number, number];
  cloud: string;
  cloudShade: string;
  far: string; // base colour for distant silhouettes
}

export const SKIES: Record<TimeOfDay, SkyDef> = {
  sunrise: {
    stops: ['#41406f', '#8a6c9e', '#e39aa6', '#f9c79b', '#fde3b4'],
    horizon: '#fde3b4', sun: '#fff1c4', moon: false,
    light: [1.02, 0.92, 0.92], add: [10, 2, 6], cloud: '#f6c3c0', cloudShade: '#c98fa5', far: '#9c7f9f',
  },
  morning: {
    stops: ['#5aa2da', '#7fbbe6', '#a8d3ee', '#d3e8ef', '#efeedd'],
    horizon: '#efeedd', sun: '#fffbe6', moon: false,
    light: [1, 1, 1], add: [0, 0, 0], cloud: '#ffffff', cloudShade: '#cfdcec', far: '#8fa9c0',
  },
  afternoon: {
    stops: ['#4b93d1', '#71b0e0', '#a2cfea', '#d8e6e3', '#f2e6c4'],
    horizon: '#f2e6c4', sun: '#fff6d8', moon: false,
    light: [1.03, 1.0, 0.94], add: [6, 3, 0], cloud: '#fffaf0', cloudShade: '#d8d4d2', far: '#9aa7b4',
  },
  sunset: {
    stops: ['#4d3f7d', '#93609a', '#e08d9d', '#f8b48e', '#ffd99a'],
    horizon: '#ffd99a', sun: '#fff0b0', moon: false,
    light: [1.0, 0.84, 0.8], add: [16, 4, 8], cloud: '#f7b3a9', cloudShade: '#b77195', far: '#8a6a96',
  },
  night: {
    stops: ['#0b1029', '#151b45', '#252a5e', '#3a3770', '#4f4179'],
    horizon: '#4f4179', sun: null, moon: true,
    light: [0.42, 0.45, 0.7], add: [0, 0, 6], cloud: '#3c3f6e', cloudShade: '#2b2c55', far: '#2f2f5b',
  },
};

/** Modify sky for weather. */
export function weatherSky(sky: SkyDef, w: Weather): SkyDef {
  if (w === 'rain' || w === 'clouds') {
    const grey = w === 'rain' ? '#7d8597' : '#a9b2c2';
    const k = w === 'rain' ? 0.55 : 0.25;
    return {
      ...sky,
      stops: sky.stops.map((c) => mix(c, grey, k)),
      horizon: mix(sky.horizon, grey, k),
      sun: w === 'rain' ? null : sky.sun,
      light: [sky.light[0] * (w === 'rain' ? 0.82 : 0.95), sky.light[1] * (w === 'rain' ? 0.85 : 0.96), sky.light[2] * (w === 'rain' ? 0.92 : 0.98)],
      cloud: mix(sky.cloud, grey, 0.4),
      cloudShade: mix(sky.cloudShade, '#5d6273', 0.4),
      far: mix(sky.far, grey, k),
    };
  }
  if (w === 'fog') {
    return { ...sky, stops: sky.stops.map((c) => mix(c, '#d9dde3', 0.45)), horizon: mix(sky.horizon, '#e3e6ea', 0.6), far: mix(sky.far, '#d4d8de', 0.55), light: [sky.light[0] * 0.97, sky.light[1] * 0.98, sky.light[2]] };
  }
  if (w === 'snow') {
    return { ...sky, stops: sky.stops.map((c) => mix(c, '#cfd8e6', 0.4)), horizon: mix(sky.horizon, '#e8eef6', 0.5), far: mix(sky.far, '#c8d2e2', 0.35), light: [sky.light[0] * 0.95, sky.light[1] * 0.98, sky.light[2] * 1.04] };
  }
  if (w === 'dust') {
    return { ...sky, stops: sky.stops.map((c) => mix(c, '#e2c08f', 0.4)), horizon: mix(sky.horizon, '#f0d29e', 0.5), far: mix(sky.far, '#c9a77a', 0.45), light: [sky.light[0] * 1.02, sky.light[1] * 0.96, sky.light[2] * 0.86] };
  }
  return sky;
}

export const SKIN = ['#f3d2b3', '#e5b892', '#cf9a72', '#ae7a55', '#8a5a3c'];
export const SKIN_SHADE = SKIN.map((c) => mix(c, '#5b2a2a', 0.22));

export interface StylePalette {
  wall: string; wallShade: string; wallLight: string;
  trim: string; trimShade: string;
  roof: string; roofShade: string; roofLight: string;
  pillar: string; pillarShade: string;
  door: string; window: string; windowLit: string;
  sign: string; signText: string; signBorder: string;
  platform: string; platformShade: string; platformLight: string;
}

export const STYLES: Record<StationStyle, StylePalette> = {
  'colonial-red': {
    wall: '#b2533e', wallShade: '#8a3b2f', wallLight: '#cd7056', trim: '#efe1c6', trimShade: '#c9b48f',
    roof: '#5d6b72', roofShade: '#3e474e', roofLight: '#7d8b90', pillar: '#4b5459', pillarShade: '#363c41',
    door: '#5a3427', window: '#3b4a63', windowLit: '#ffd98a', sign: '#2f7a66', signText: '#f4f0e0', signBorder: '#e9e2c8',
    platform: '#c9bfb0', platformShade: '#a99f92', platformLight: '#ddd4c6',
  },
  'colonial-cream': {
    wall: '#e8d6aa', wallShade: '#c7b080', wallLight: '#f5e8c6', trim: '#ffffff', trimShade: '#d9d2c0',
    roof: '#4f6d7a', roofShade: '#36505c', roofLight: '#6f8f9c', pillar: '#556a73', pillarShade: '#3b4c54',
    door: '#6a4630', window: '#384d66', windowLit: '#ffdf96', sign: '#2b6f8f', signText: '#ffffff', signBorder: '#dfe8ec',
    platform: '#cdc4b4', platformShade: '#ada493', platformLight: '#e1d9ca',
  },
  mughal: {
    wall: '#b9633f', wallShade: '#904a30', wallLight: '#d2805a', trim: '#f4ecdc', trimShade: '#d6c9b0',
    roof: '#7b4a39', roofShade: '#5a3328', roofLight: '#9a6450', pillar: '#a5553a', pillarShade: '#7e3f2c',
    door: '#4e2c22', window: '#3a3f5c', windowLit: '#ffd27f', sign: '#7a2f3b', signText: '#f9eccc', signBorder: '#e8c27a',
    platform: '#d0b9a0', platformShade: '#b09a83', platformLight: '#e2cfb8',
  },
  modern: {
    wall: '#d9dee0', wallShade: '#b2b9bd', wallLight: '#eef1f2', trim: '#2f8a68', trimShade: '#226a50',
    roof: '#e9ecee', roofShade: '#c3c9cd', roofLight: '#ffffff', pillar: '#9aa4aa', pillarShade: '#7b858b',
    door: '#3e5b6e', window: '#7fb3cf', windowLit: '#ffe9a8', sign: '#1f6e55', signText: '#ffffff', signBorder: '#d7efe5',
    platform: '#c8ccce', platformShade: '#a8adb0', platformLight: '#dde0e1',
  },
  hill: {
    wall: '#9b8f80', wallShade: '#7b7064', wallLight: '#b5aa9b', trim: '#6b4a32', trimShade: '#4f3523',
    roof: '#3f6b55', roofShade: '#2d5040', roofLight: '#56886d', pillar: '#6b4a32', pillarShade: '#4f3523',
    door: '#4f3523', window: '#3c4f5e', windowLit: '#ffd88a', sign: '#2c5545', signText: '#f2ead2', signBorder: '#c9b48c',
    platform: '#aeaba3', platformShade: '#8f8c85', platformLight: '#c4c1b9',
  },
  frontier: {
    wall: '#a87a58', wallShade: '#86603f', wallLight: '#c09271', trim: '#5b3b26', trimShade: '#41291a',
    roof: '#6a5444', roofShade: '#4c3b2f', roofLight: '#86705f', pillar: '#5b3b26', pillarShade: '#41291a',
    door: '#3e2718', window: '#3f3f55', windowLit: '#ffd17c', sign: '#2d5a3f', signText: '#f6eed6', signBorder: '#d4b47a',
    platform: '#c3b39e', platformShade: '#a39380', platformLight: '#d6c8b4',
  },
  desert: {
    wall: '#dcb67e', wallShade: '#bb935e', wallLight: '#ecca97', trim: '#f6ead0', trimShade: '#d8c6a3',
    roof: '#a1704a', roofShade: '#7d5436', roofLight: '#bb8a62', pillar: '#b48a5c', pillarShade: '#946d45',
    door: '#5b3a24', window: '#46405a', windowLit: '#ffd47e', sign: '#8a3a2a', signText: '#fff1d6', signBorder: '#f1d6a0',
    platform: '#d8c3a0', platformShade: '#b8a383', platformLight: '#e8d6b6',
  },
  sindhi: {
    wall: '#efe9df', wallShade: '#cfc6b8', wallLight: '#fbf8f2', trim: '#2e5f9a', trimShade: '#21487a',
    roof: '#8e3b35', roofShade: '#6c2b27', roofLight: '#ad544d', pillar: '#2e5f9a', pillarShade: '#21487a',
    door: '#7a2e2a', window: '#2f4e7a', windowLit: '#ffd889', sign: '#a2312c', signText: '#ffffff', signBorder: '#f0e0c0',
    platform: '#d3c9b8', platformShade: '#b3a998', platformLight: '#e4dccd',
  },
  baloch: {
    wall: '#b8a58a', wallShade: '#97856c', wallLight: '#cdbca2', trim: '#7d4b3a', trimShade: '#5e3629',
    roof: '#6f6458', roofShade: '#52493f', roofLight: '#8a7f72', pillar: '#7d6b58', pillarShade: '#5f5041',
    door: '#4d3326', window: '#3e4558', windowLit: '#ffd283', sign: '#86452f', signText: '#fbefd8', signBorder: '#d9c29a',
    platform: '#bcb2a3', platformShade: '#9c9284', platformLight: '#d0c7b9',
  },
  'blue-tile': {
    wall: '#b9744e', wallShade: '#955a3a', wallLight: '#d08e66', trim: '#2c6fb0', trimShade: '#1f538a',
    roof: '#2f5f8f', roofShade: '#22476d', roofLight: '#4c82b6', pillar: '#2c6fb0', pillarShade: '#1f538a',
    door: '#4c2c1f', window: '#2e4466', windowLit: '#ffd480', sign: '#1f5d99', signText: '#ffffff', signBorder: '#bcd6f0',
    platform: '#d1bfa8', platformShade: '#b19f89', platformLight: '#e3d3be',
  },
  brick: {
    wall: '#a65a44', wallShade: '#7f4333', wallLight: '#c0735a', trim: '#e9dfcb', trimShade: '#c4b79d',
    roof: '#56656b', roofShade: '#3c484d', roofLight: '#74848a', pillar: '#4f5b60', pillarShade: '#384145',
    door: '#4f3326', window: '#384660', windowLit: '#ffd685', sign: '#2f6c52', signText: '#f6f2e2', signBorder: '#e2dcc4',
    platform: '#c6bcae', platformShade: '#a69c8f', platformLight: '#dad1c4',
  },
};
