// WINDOW SEAT claim relayer.
// Mints collectibles to players' wallets so they never need gas.
// The relayer key lives ONLY here (server-side), never in the game bundle.
//
//   npm start            -> uses ../.env           (Fuji)
//   npm run start:local  -> also loads ../.env.localchain (local Hardhat node)
import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import * as path from 'node:path';
import { ethers } from 'ethers';

const ROOT = path.resolve(import.meta.dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });
if (process.env.ENV_FILE) dotenv.config({ path: path.join(ROOT, process.env.ENV_FILE), override: true });

const env = (k: string, d = '') => (process.env[k] ?? d).trim();
const CHAIN_ID = Number(env('VITE_CHAIN_ID', '43113'));
const RPC = env('SERVER_RPC_URL') || (CHAIN_ID === 31337 ? 'http://127.0.0.1:8545' : env('FUJI_RPC_URL', 'https://api.avax-test.network/ext/bc/C/rpc'));
const COLLECTION = env('VITE_COLLECTION_ADDRESS');
const KEY = env('RELAYER_PRIVATE_KEY') || env('DEPLOYER_PRIVATE_KEY');
const PORT = Number(env('PORT', '8787'));
const ORIGINS = env('CLAIM_ALLOWED_ORIGINS', 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);
const MAX_PER_DAY = Number(env('CLAIM_MAX_PER_DAY', '250'));
const MAX_PER_REQUEST = 60;

if (!COLLECTION) throw new Error('VITE_COLLECTION_ADDRESS is not set. Deploy the contracts first (npm run chain:deploy).');
if (!KEY) throw new Error('RELAYER_PRIVATE_KEY (or DEPLOYER_PRIVATE_KEY) is not set in .env.');

const ABI = [
  'function mintClaimBatch(address to, uint256[] ids)',
  'function claimedBatch(address player, uint256[] ids) view returns (bool[])',
  'function isValidToken(uint256 id) view returns (bool)',
  'function postcardCount() view returns (uint256)',
  'function itemCount() view returns (uint256)',
  'function openClaim() view returns (bool)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
  'function MINTER_ROLE() view returns (bytes32)',
];

const provider = new ethers.JsonRpcProvider(RPC, CHAIN_ID);
const wallet = new ethers.Wallet(KEY.startsWith('0x') ? KEY : `0x${KEY}`, provider);
const signer = new ethers.NonceManager(wallet);
const collection = new ethers.Contract(COLLECTION, ABI, signer);

// valid-id range cached from chain
let range = { postcards: 0, items: 0, at: 0 };
async function validRange() {
  if (Date.now() - range.at > 60_000) {
    const [p, i] = await Promise.all([collection.postcardCount(), collection.itemCount()]);
    range = { postcards: Number(p), items: Number(i), at: Date.now() };
  }
  return range;
}
const isValid = (id: number, r: typeof range) => (id >= 1 && id <= r.postcards) || (id > 1000 && id <= 1000 + r.items);

// naive in-memory rate limit (per address per UTC day). Use Redis/KV in production.
const usage = new Map<string, { day: string; count: number }>();
function allow(address: string, n: number) {
  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(address);
  const count = u && u.day === day ? u.count : 0;
  if (count + n > MAX_PER_DAY) return false;
  usage.set(address, { day, count: count + n });
  return true;
}

// serialize transactions so nonces never collide
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

const app = express();
app.use(express.json({ limit: '32kb' }));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || ORIGINS.includes('*') || ORIGINS.includes(origin)) }));

app.get('/api/health', async (_req, res) => {
  try {
    const [bal, open, role] = await Promise.all([provider.getBalance(wallet.address), collection.openClaim(), collection.MINTER_ROLE()]);
    const isMinter = await collection.hasRole(role, wallet.address);
    res.json({ ok: true, chainId: CHAIN_ID, rpc: RPC.replace(/\/\/[^@]*@/, '//***@'), collection: COLLECTION, relayer: wallet.address, relayerBalance: ethers.formatEther(bal), relayerIsMinter: isMinter, openClaim: open });
  } catch (e) {
    res.status(500).json({ ok: false, error: (e as Error).message });
  }
});

app.post('/api/claim', async (req, res) => {
  try {
    const { address, tokenIds } = req.body ?? {};
    if (typeof address !== 'string' || !ethers.isAddress(address)) return res.status(400).json({ error: 'A valid wallet address is required.' });
    if (!Array.isArray(tokenIds) || tokenIds.length === 0) return res.status(400).json({ error: 'tokenIds must be a non-empty array.' });
    const to = ethers.getAddress(address);
    const r = await validRange();
    const ids = Array.from(new Set(tokenIds.map(Number))).filter((n) => Number.isInteger(n) && isValid(n, r)).slice(0, MAX_PER_REQUEST);
    if (!ids.length) return res.status(400).json({ error: 'No valid token ids.' });
    const done: boolean[] = await collection.claimedBatch(to, ids);
    const fresh = ids.filter((_, i) => !done[i]);
    const already = ids.filter((_, i) => done[i]);
    if (!fresh.length) return res.json({ minted: [], alreadyClaimed: already, txHash: null });
    if (!allow(to.toLowerCase(), fresh.length)) return res.status(429).json({ error: 'Daily claim limit reached for this wallet. Try again tomorrow.' });
    const receipt = await enqueue(async () => {
      const tx = await collection.mintClaimBatch(to, fresh);
      return tx.wait();
    });
    res.json({ minted: fresh, alreadyClaimed: already, txHash: receipt?.hash ?? null });
  } catch (e) {
    const err = e as { shortMessage?: string; message: string };
    console.error('claim failed:', err.shortMessage ?? err.message);
    res.status(500).json({ error: err.shortMessage ?? 'Mint failed. Check the relayer balance and MINTER_ROLE.' });
  }
});

app.listen(PORT, () => {
  console.log(`Window Seat claim server on http://localhost:${PORT}`);
  console.log(`  chain ${CHAIN_ID} via ${RPC}`);
  console.log(`  collection ${COLLECTION}`);
  console.log(`  relayer ${wallet.address}`);
  console.log(`  allowed origins: ${ORIGINS.join(', ')}`);
});
