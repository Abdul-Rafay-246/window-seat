import * as fs from 'fs';
import * as path from 'path';

export const ROOT = path.resolve(__dirname, '..', '..');

/** Insert or replace KEY=value lines in an env file, keeping everything else. */
export function updateEnvFile(file: string, values: Record<string, string>) {
  const full = path.isAbsolute(file) ? file : path.join(ROOT, file);
  let text = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  for (const [k, v] of Object.entries(values)) {
    const re = new RegExp(`^${k}=.*$`, 'm');
    if (re.test(text)) text = text.replace(re, `${k}=${v}`);
    else text += (text.endsWith('\n') || text === '' ? '' : '\n') + `${k}=${v}\n`;
  }
  fs.writeFileSync(full, text);
  return full;
}

/** The env file a given network should write to: Fuji -> .env, local chain -> .env.localchain */
export function envFileFor(network: string) {
  return network === 'fuji' ? '.env' : '.env.localchain';
}

export function readManifest(): { postcards: number; items: number } {
  const p = path.join(ROOT, 'public', 'nft', 'manifest.json');
  if (fs.existsSync(p)) {
    const m = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { postcards: m.postcards, items: m.items };
  }
  const postcards = Number(process.env.POSTCARD_COUNT || 0), items = Number(process.env.ITEM_COUNT || 0);
  if (!postcards || !items) throw new Error('No NFT manifest found. Run `npm run nft:assets` in the project root first.');
  return { postcards, items };
}
