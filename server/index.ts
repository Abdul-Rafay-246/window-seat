// Local / self-hosted runner for the WINDOW SEAT claim relayer.
// Production runs the same logic as a Firebase Cloud Function (../functions).
//
//   npm start            -> uses ../.env           (Fuji)
//   npm run start:local  -> also loads ../.env.localchain (local Hardhat node)
import * as dotenv from 'dotenv';
import * as path from 'node:path';
import { createClaimApp } from '../functions/src/claim-core';

const ROOT = path.resolve(import.meta.dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
if (process.env.ENV_FILE) dotenv.config({ path: path.join(ROOT, process.env.ENV_FILE), override: true });

const env = (k: string, d = '') => (process.env[k] ?? d).trim();
const chainId = Number(env('VITE_CHAIN_ID', '43113'));
const config = {
  chainId,
  rpcUrl: env('SERVER_RPC_URL') || (chainId === 31337 ? 'http://127.0.0.1:8545' : env('FUJI_RPC_URL', 'https://api.avax-test.network/ext/bc/C/rpc')),
  collection: env('VITE_COLLECTION_ADDRESS'),
  relayerKey: env('RELAYER_PRIVATE_KEY') || env('DEPLOYER_PRIVATE_KEY'),
  allowedOrigins: env('CLAIM_ALLOWED_ORIGINS', 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  maxPerDay: Number(env('CLAIM_MAX_PER_DAY', '250')),
};
if (!config.collection) throw new Error('VITE_COLLECTION_ADDRESS is not set. Deploy the contracts first (npm run chain:deploy).');
if (!config.relayerKey) throw new Error('RELAYER_PRIVATE_KEY (or DEPLOYER_PRIVATE_KEY) is not set in .env.');

const PORT = Number(env('PORT', '8787'));
createClaimApp(() => config).listen(PORT, () => {
  console.log(`Window Seat claim server on http://localhost:${PORT}`);
  console.log(`  chain ${config.chainId} via ${config.rpcUrl}`);
  console.log(`  collection ${config.collection}`);
  console.log(`  allowed origins: ${config.allowedOrigins.join(', ')}`);
});
