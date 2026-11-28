import { ethers, network } from 'hardhat';
import * as fs from 'fs';
import * as path from 'path';
import { ROOT, envFileFor, readManifest, updateEnvFile } from './envfile';

/**
 * Deploys WindowSeatCollectibles + WindowSeatMarket, wires roles and writes the
 * addresses into the project env file so the game and the claim server pick them up.
 *
 *   npm run deploy:fuji      (uses DEPLOYER_PRIVATE_KEY from ../.env)
 *   npm run deploy:local     (uses the local Hardhat node's funded accounts)
 */
async function main() {
  const [deployer, localSecond] = await ethers.getSigners();
  if (!deployer) throw new Error('No deployer account. Set DEPLOYER_PRIVATE_KEY in .env (see .env.example).');
  const isLocal = network.name !== 'fuji';
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const bal = await ethers.provider.getBalance(deployer.address);
  console.log(`Network ${network.name} (chain ${chainId})`);
  console.log(`Deployer ${deployer.address}  balance ${ethers.formatEther(bal)} AVAX`);
  if (bal === 0n) throw new Error('Deployer has no AVAX. Get test AVAX from https://core.app/tools/testnet-faucet/ (Fuji).');

  const { postcards, items } = readManifest();
  const baseUri = process.env.NFT_BASE_URI?.trim() || (isLocal ? 'http://localhost:5173/nft/' : '');
  if (!baseUri) throw new Error('Set NFT_BASE_URI in .env (e.g. https://your-game.vercel.app/nft/ or run `npm run nft:pin`).');
  const royaltyBps = Number(process.env.ROYALTY_BPS ?? 500);
  const feeBps = Number(process.env.MARKET_FEE_BPS ?? 250);
  const treasury = process.env.TREASURY_ADDRESS?.trim() || deployer.address;
  const openClaim = (process.env.OPEN_CLAIM ?? 'true').toLowerCase() === 'true';

  let relayer = deployer.address;
  if (process.env.RELAYER_PRIVATE_KEY?.trim()) relayer = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY.trim()).address;
  else if (isLocal && localSecond) relayer = localSecond.address;

  console.log(`Tokens: ${postcards} postcards, ${items} items  |  baseURI ${baseUri}`);
  const Collectibles = await ethers.getContractFactory('WindowSeatCollectibles');
  const collection = await Collectibles.deploy(baseUri, postcards, items, deployer.address, treasury, royaltyBps);
  await collection.waitForDeployment();
  const collectionAddr = await collection.getAddress();
  console.log(`WindowSeatCollectibles  ${collectionAddr}`);

  const Market = await ethers.getContractFactory('WindowSeatMarket');
  const market = await Market.deploy(deployer.address, feeBps, treasury);
  await market.waitForDeployment();
  const marketAddr = await market.getAddress();
  console.log(`WindowSeatMarket        ${marketAddr}`);

  if (relayer.toLowerCase() !== deployer.address.toLowerCase()) {
    await (await collection.grantRole(await collection.MINTER_ROLE(), relayer)).wait();
  }
  if (openClaim) await (await collection.setOpenClaim(true)).wait();
  console.log(`Relayer (MINTER_ROLE)   ${relayer}`);
  console.log(`Open self-claim         ${openClaim}`);

  const startBlock = await ethers.provider.getBlockNumber();
  const deployment = {
    network: network.name, chainId, deployedAt: new Date().toISOString(), startBlock,
    deployer: deployer.address, relayer, treasury,
    collection: collectionAddr, market: marketAddr,
    baseUri, postcards, items, royaltyBps, feeBps, openClaim,
  };
  const dir = path.join(__dirname, '..', 'deployments');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${network.name}.json`), JSON.stringify(deployment, null, 2));

  const envFile = updateEnvFile(envFileFor(network.name), {
    VITE_CHAIN_ID: String(chainId),
    VITE_COLLECTION_ADDRESS: collectionAddr,
    VITE_MARKET_ADDRESS: marketAddr,
    ...(isLocal
      ? {
          VITE_RPC_URL: 'http://127.0.0.1:8545',
          VITE_EXPLORER_URL: '',
          VITE_CLAIM_API_URL: 'http://localhost:8787',
          VITE_MINT_MODE: 'relayer',
          // Hardhat's well-known local test account #1 (public, holds no real value). Local chain only.
          RELAYER_PRIVATE_KEY: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
          CLAIM_ALLOWED_ORIGINS: 'http://localhost:5173,http://localhost:5174',
        }
      : {}),
  });
  console.log(`\nSaved deployments/${network.name}.json and updated ${path.relative(ROOT, envFile)}`);
  if (!isLocal) {
    // Non-secret params for the Firebase claim function (the relayer key goes into Firebase Secret Manager).
    const fnEnv = updateEnvFile(path.join(ROOT, 'functions', '.env'), {
      COLLECTION_ADDRESS: collectionAddr,
      CHAIN_ID: String(chainId),
      RPC_URL: process.env.FUJI_RPC_URL?.trim() || 'https://api.avax-test.network/ext/bc/C/rpc',
      ALLOWED_ORIGINS: process.env.CLAIM_ALLOWED_ORIGINS?.trim() || '*',
      MAX_PER_DAY: process.env.CLAIM_MAX_PER_DAY?.trim() || '250',
    });
    console.log(`Updated ${path.relative(ROOT, fnEnv)} for the Firebase claim function`);
    console.log(`Explorer: https://testnet.snowtrace.io/address/${collectionAddr}`);
    console.log('Next: npm run verify:fuji (optional), then start the claim server and the game.');
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
