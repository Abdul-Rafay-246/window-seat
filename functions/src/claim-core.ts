// Shared claim-relayer logic for WINDOW SEAT.
// Used by the Firebase Cloud Function (functions/src/index.ts) and by the
// local Express server (server/index.ts), so both behave identically.
import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { ethers } from 'ethers';

export interface ClaimConfig {
  chainId: number;
  rpcUrl: string;
  collection: string;
  relayerKey: string;
  allowedOrigins: string[];
  maxPerDay: number;
}

const ABI = [
  'function mintClaimBatch(address to, uint256[] ids)',
  'function claimedBatch(address player, uint256[] ids) view returns (bool[])',
  'function postcardCount() view returns (uint256)',
  'function itemCount() view returns (uint256)',
  'function openClaim() view returns (bool)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
  'function MINTER_ROLE() view returns (bytes32)',
];
const MAX_PER_REQUEST = 60;

export function createClaimApp(getConfig: () => ClaimConfig): Express {
  // Everything chain-related is created lazily on first request, because
  // Firebase only exposes params/secrets at runtime.
  let ctx: ReturnType<typeof init> | null = null;
  const context = () => (ctx ??= init(getConfig()));

  const app = express();
  app.use(express.json({ limit: '32kb' }));
  app.use(cors({ origin: (origin, cb) => {
    const allowed = getConfig().allowedOrigins;
    cb(null, !origin || allowed.includes('*') || allowed.includes(origin));
  } }));

  const health = async (_req: Request, res: Response) => {
    try {
      const c = context();
      const [bal, open, role] = await Promise.all([c.provider.getBalance(c.wallet.address), c.collection.openClaim(), c.collection.MINTER_ROLE()]);
      res.json({
        ok: true, chainId: c.cfg.chainId, collection: c.cfg.collection, relayer: c.wallet.address,
        relayerBalance: ethers.formatEther(bal), relayerIsMinter: await c.collection.hasRole(role, c.wallet.address), openClaim: open,
      });
    } catch (e) {
      res.status(500).json({ ok: false, error: (e as Error).message });
    }
  };

  const claim = async (req: Request, res: Response) => {
    try {
      const c = context();
      const { address, tokenIds } = req.body ?? {};
      if (typeof address !== 'string' || !ethers.isAddress(address)) return void res.status(400).json({ error: 'A valid wallet address is required.' });
      if (!Array.isArray(tokenIds) || tokenIds.length === 0) return void res.status(400).json({ error: 'tokenIds must be a non-empty array.' });
      const to = ethers.getAddress(address);
      const r = await c.validRange();
      const ids = Array.from(new Set(tokenIds.map(Number))).filter((n) => Number.isInteger(n) && c.isValid(n, r)).slice(0, MAX_PER_REQUEST);
      if (!ids.length) return void res.status(400).json({ error: 'No valid token ids.' });
      const done: boolean[] = await c.collection.claimedBatch(to, ids);
      const fresh = ids.filter((_, i) => !done[i]);
      const already = ids.filter((_, i) => done[i]);
      if (!fresh.length) return void res.json({ minted: [], alreadyClaimed: already, txHash: null });
      if (!c.allow(to.toLowerCase(), fresh.length)) return void res.status(429).json({ error: 'Daily claim limit reached for this wallet. Try again tomorrow.' });
      const receipt = await c.enqueue(async () => {
        const tx = await c.collection.mintClaimBatch(to, fresh);
        return tx.wait();
      });
      res.json({ minted: fresh, alreadyClaimed: already, txHash: receipt?.hash ?? null });
    } catch (e) {
      const err = e as { shortMessage?: string; message: string };
      console.error('claim failed:', err.shortMessage ?? err.message);
      res.status(500).json({ error: err.shortMessage ?? 'Mint failed. Check the relayer balance and MINTER_ROLE.' });
    }
  };

  // Mounted at both "/x" and "/api/x" so it works behind a function base URL
  // (…/cloudfunctions.net/api + /claim) and behind a plain host (+ /api/claim).
  for (const prefix of ['', '/api']) {
    app.get(`${prefix}/health`, health);
    app.post(`${prefix}/claim`, claim);
  }
  return app;
}

function init(cfg: ClaimConfig) {
  if (!cfg.collection) throw new Error('Collection address is not configured.');
  if (!cfg.relayerKey) throw new Error('Relayer private key is not configured.');
  const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId, { staticNetwork: true });
  const wallet = new ethers.Wallet(cfg.relayerKey.startsWith('0x') ? cfg.relayerKey : `0x${cfg.relayerKey}`, provider);
  const signer = new ethers.NonceManager(wallet);
  const collection = new ethers.Contract(cfg.collection, ABI, signer);

  let range = { postcards: 0, items: 0, at: 0 };
  const validRange = async () => {
    if (Date.now() - range.at > 60_000) {
      const [p, i] = await Promise.all([collection.postcardCount(), collection.itemCount()]);
      range = { postcards: Number(p), items: Number(i), at: Date.now() };
    }
    return range;
  };
  const isValid = (id: number, r: typeof range) => (id >= 1 && id <= r.postcards) || (id > 1000 && id <= 1000 + r.items);

  // Per-instance daily cap. The on-chain "one per wallet per token" rule is the real guard.
  const usage = new Map<string, { day: string; count: number }>();
  const allow = (address: string, n: number) => {
    const day = new Date().toISOString().slice(0, 10);
    const u = usage.get(address);
    const count = u && u.day === day ? u.count : 0;
    if (count + n > cfg.maxPerDay) return false;
    usage.set(address, { day, count: count + n });
    return true;
  };

  // Serialize transactions so nonces never collide (run the function with maxInstances: 1).
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  };

  return { cfg, provider, wallet, collection, validRange, isValid, allow, enqueue };
}
