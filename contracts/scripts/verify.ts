import { run, network } from 'hardhat';
import * as fs from 'fs';
import * as path from 'path';

/** Verifies both contracts on the Fuji explorer using the saved deployment file. */
async function main() {
  const file = path.join(__dirname, '..', 'deployments', `${network.name}.json`);
  if (!fs.existsSync(file)) throw new Error(`No deployment for ${network.name}. Deploy first.`);
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const tasks = [
    { address: d.collection, constructorArguments: [d.baseUri, d.postcards, d.items, d.deployer, d.treasury, d.royaltyBps] },
    { address: d.market, constructorArguments: [d.deployer, d.feeBps, d.treasury] },
  ];
  for (const t of tasks) {
    try {
      await run('verify:verify', t);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.toLowerCase().includes('already verified')) console.log(`${t.address} already verified`);
      else throw e;
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
