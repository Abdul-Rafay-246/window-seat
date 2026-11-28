// Renders every collectible (postcards + cabin items) to a crisp PNG and writes
// ERC-1155 metadata JSON next to it, ready to be served from public/nft/ or pinned to IPFS.
//
//   npm run nft:assets
//
// Uses NFT_BASE_URI (from .env) for the image links; defaults to the local dev server.
import './canvas-shim';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as dotenv from 'dotenv';
import { P } from '../../src/art/pixel';
import { postcardArt, PC_W, PC_H } from '../../src/art/postcard';
import { itemCanvas, wallpaperCanvas, floorCanvas, curtainCanvas } from '../../src/art/items';
import { drawText } from '../../src/art/font';
import { ITEM } from '../../src/data/items';
import { ALL_TOKEN_IDS, tokenInfo, POSTCARD_COUNT, ITEM_COUNT } from '../../src/chain/tokens';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
dotenv.config({ path: path.join(ROOT, '.env') });
export const OUT = path.join(ROOT, 'public', 'nft');

const RARITY_COL: Record<string, string> = { common: '#6a7a5a', uncommon: '#2f6c8a', rare: '#8a3a6a', legendary: '#b8861a' };

function upscale(src: P, s: number): P {
  const out = new P(src.w * s, src.h * s);
  out.ctx.imageSmoothingEnabled = false;
  out.ctx.drawImage(src.canvas, 0, 0, src.w * s, src.h * s);
  return out;
}

function postcardImage(cityRef: string, name: string, rarity: string): P {
  const p = new P(PC_W + 4, PC_H + 20);
  p.rect(0, 0, p.w, p.h, '#fbf5e6');
  p.box(0, 0, p.w, p.h, '#2b1f33');
  p.blit(postcardArt(cityRef), 2, 2);
  p.box(1, 1, PC_W + 2, PC_H + 2, '#2b1f33');
  drawText(p, name.toUpperCase(), 5, PC_H + 8, '#2b1f33');
  p.rect(p.w - 14, PC_H + 7, 9, 9, RARITY_COL[rarity] ?? '#6a7a5a');
  drawText(p, 'WS', p.w - 30, PC_H + 8, '#8a7a62', { small: true });
  return upscale(p, 4);
}

function itemImage(id: string, rarity: string): P {
  const def = ITEM[id];
  const p = new P(64, 64);
  p.vgrad(0, 0, 64, 64, ['#f6ecd6', '#efe2c4', '#e3d0a8']);
  p.box(0, 0, 64, 64, '#2b1f33');
  p.box(1, 1, 62, 62, RARITY_COL[rarity] ?? '#6a7a5a');
  if (def.category === 'wallpaper' || def.category === 'floor' || def.category === 'curtain') {
    const pat = def.category === 'wallpaper' ? wallpaperCanvas(id, 48, 48) : def.category === 'floor' ? floorCanvas(id, 48, 48) : curtainCanvas(id, 48, 48);
    p.blit(pat, 8, 8);
    p.box(7, 7, 50, 50, '#2b1f33');
  } else {
    const src = itemCanvas(id);
    const s = Math.max(1, Math.floor(Math.min(54 / src.width, 54 / src.height)));
    const w = src.width * s, h = src.height * s;
    p.ctx.imageSmoothingEnabled = false;
    p.ctx.drawImage(src, Math.round((64 - w) / 2), Math.round((64 - h) / 2), w, h);
  }
  return upscale(p, 8);
}

function save(p: P, file: string) {
  const buf = (p.canvas as unknown as { toBuffer(mime: string): Buffer }).toBuffer('image/png');
  fs.writeFileSync(file, buf);
}

export function metadataFor(id: number, imageBase: string, gameUrl: string) {
  const t = tokenInfo(id)!;
  const attributes = [
    { trait_type: 'Type', value: t.kind === 'postcard' ? 'Postcard' : t.category },
    { trait_type: 'Rarity', value: t.rarity[0].toUpperCase() + t.rarity.slice(1) },
    ...(t.city ? [{ trait_type: 'City', value: t.city }] : []),
    ...(t.region ? [{ trait_type: 'Region', value: t.region }] : []),
  ];
  return {
    name: t.name,
    description: `${t.description}\n\nA collectible from WINDOW SEAT, a pixel-art railway journey across Pakistan.`,
    image: `${imageBase}${id}.png`,
    external_url: gameUrl || undefined,
    attributes,
  };
}

export function collectionMetadata(imageBase: string, gameUrl: string) {
  return {
    name: 'Window Seat Collectibles',
    description: 'Postcards, souvenirs and cabin treasures collected on a cozy railway journey across Pakistan in WINDOW SEAT.',
    image: `${imageBase}collection.png`,
    external_link: gameUrl || undefined,
  };
}

function main() {
  let base = process.env.NFT_BASE_URI?.trim() || 'http://localhost:5173/nft/';
  if (base.startsWith('ipfs://')) base = 'http://localhost:5173/nft/'; // images get re-linked by nft:pin
  if (!base.endsWith('/')) base += '/';
  const gameUrl = process.env.GAME_URL?.trim() || '';
  fs.mkdirSync(OUT, { recursive: true });
  let n = 0;
  for (const id of ALL_TOKEN_IDS) {
    const t = tokenInfo(id)!;
    const img = t.kind === 'postcard' ? postcardImage(t.ref, t.city ?? t.name, t.rarity) : itemImage(t.ref, t.rarity);
    save(img, path.join(OUT, `${id}.png`));
    fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(metadataFor(id, base, gameUrl), null, 2));
    n++;
  }
  save(postcardImage('karachi', 'Window Seat', 'legendary'), path.join(OUT, 'collection.png'));
  fs.writeFileSync(path.join(OUT, 'collection.json'), JSON.stringify(collectionMetadata(base, gameUrl), null, 2));
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ postcards: POSTCARD_COUNT, items: ITEM_COUNT, itemOffset: 1000, baseUri: base, generatedAt: new Date().toISOString() }, null, 2));
  console.log(`Wrote ${n} tokens (${POSTCARD_COUNT} postcards, ${ITEM_COUNT} items) to public/nft/ with base ${base}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) main();
