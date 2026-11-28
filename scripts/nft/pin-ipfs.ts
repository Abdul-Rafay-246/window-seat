// Uploads the generated NFT images and metadata to IPFS via Pinata, then writes
// NFT_BASE_URI=ipfs://<metadataCID>/ into .env.
//
//   1. npm run nft:assets      (generate public/nft)
//   2. set PINATA_JWT in .env
//   3. npm run nft:pin
//   4. (if contracts are already deployed) npm run chain:set-base-uri
//
// Two uploads are needed: images first (their CID goes into every JSON), then metadata.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as dotenv from 'dotenv';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
dotenv.config({ path: path.join(ROOT, '.env') });
const NFT = path.join(ROOT, 'public', 'nft');
const JWT = process.env.PINATA_JWT?.trim();

async function pinDirectory(dirName: string, files: { name: string; data: Buffer; type: string }[]): Promise<string> {
  const form = new FormData();
  for (const f of files) form.append('file', new Blob([f.data], { type: f.type }), `${dirName}/${f.name}`);
  form.append('pinataMetadata', JSON.stringify({ name: dirName }));
  form.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${JWT}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Pinata upload failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { IpfsHash: string };
  return json.IpfsHash;
}

function updateEnv(key: string, value: string) {
  const file = path.join(ROOT, '.env');
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const re = new RegExp(`^${key}=.*$`, 'm');
  text = re.test(text) ? text.replace(re, `${key}=${value}`) : text + `\n${key}=${value}\n`;
  fs.writeFileSync(file, text);
}

async function main() {
  if (!JWT) throw new Error('Set PINATA_JWT in .env (create a free key at https://app.pinata.cloud/developers/api-keys).');
  if (!fs.existsSync(path.join(NFT, 'manifest.json'))) throw new Error('Run `npm run nft:assets` first.');
  const pngs = fs.readdirSync(NFT).filter((f) => f.endsWith('.png'));
  console.log(`Uploading ${pngs.length} images...`);
  const imgCid = await pinDirectory('window-seat-images', pngs.map((name) => ({ name, data: fs.readFileSync(path.join(NFT, name)), type: 'image/png' })));
  console.log(`images  ipfs://${imgCid}/`);

  const jsons = fs.readdirSync(NFT).filter((f) => f.endsWith('.json') && f !== 'manifest.json');
  const relinked = jsons.map((name) => {
    const meta = JSON.parse(fs.readFileSync(path.join(NFT, name), 'utf8'));
    const file = path.basename(String(meta.image));
    meta.image = `ipfs://${imgCid}/${file}`;
    return { name, data: Buffer.from(JSON.stringify(meta, null, 2)), type: 'application/json' };
  });
  console.log(`Uploading ${relinked.length} metadata files...`);
  const metaCid = await pinDirectory('window-seat-metadata', relinked);
  const base = `ipfs://${metaCid}/`;
  console.log(`metadata ${base}`);
  updateEnv('NFT_BASE_URI', base);
  console.log(`\nSaved NFT_BASE_URI=${base} to .env`);
  console.log(`Preview: https://gateway.pinata.cloud/ipfs/${metaCid}/1.json`);
  console.log('If the contracts are already deployed, run: npm run chain:set-base-uri');
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exitCode = 1;
});
