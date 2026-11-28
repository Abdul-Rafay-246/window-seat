import { ethers, network } from 'hardhat';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Optional: puts a few starter listings on the marketplace so the Bazaar isn't
 * empty for a demo. The deployer mints itself a handful of collectibles and
 * lists them for small test-AVAX prices.
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'deployments', `${network.name}.json`), 'utf8'));
  const collection = await ethers.getContractAt('WindowSeatCollectibles', d.collection);
  const market = await ethers.getContractAt('WindowSeatMarket', d.market);
  const ids = [1, 2, 6, 10, 39, 1004, 1005, 1032, 1034, 1040].filter((id) => id <= d.postcards || (id > 1000 && id <= 1000 + d.items));
  const already = await collection.claimedBatch(deployer.address, ids);
  const toMint = ids.filter((_, i) => !already[i]);
  if (toMint.length) await (await collection.mintClaimBatch(deployer.address, toMint)).wait();
  if (!(await collection.isApprovedForAll(deployer.address, d.market))) await (await collection.setApprovalForAll(d.market, true)).wait();
  for (const [i, id] of ids.entries()) {
    const price = ethers.parseEther(id < 1000 ? ['0.05', '0.04', '0.03'][i % 3] : ['0.01', '0.02', '0.015'][i % 3]);
    await (await market.list(d.collection, id, 1, price)).wait();
    console.log(`listed token ${id} for ${ethers.formatEther(price)} AVAX`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
