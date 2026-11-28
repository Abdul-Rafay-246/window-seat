import { ethers, network } from 'hardhat';
import * as fs from 'fs';
import * as path from 'path';

/** Points token metadata at a new location, e.g. after `npm run nft:pin` (ipfs://CID/). */
async function main() {
  const uri = process.env.NFT_BASE_URI?.trim();
  if (!uri) throw new Error('Set NFT_BASE_URI in .env first.');
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'deployments', `${network.name}.json`), 'utf8'));
  const c = await ethers.getContractAt('WindowSeatCollectibles', d.collection);
  await (await c.setBaseURI(uri.endsWith('/') ? uri : uri + '/')).wait();
  console.log(`baseURI -> ${await c.baseURI()}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
