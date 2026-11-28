import { Contract, JsonRpcProvider, formatEther, parseEther } from 'ethers';
import { ADDRESSES, CHAIN, CLAIM_API, MINT_MODE } from './config';
import { getSigner, walletStore } from './wallet';
import { ALL_TOKEN_IDS, tokenIdFor, TokenKind } from './tokens';
import { actions } from '../state/store';

// Contract calls for minting and the marketplace.

const COLLECTION_ABI = [
  'function balanceOfBatch(address[] accounts, uint256[] ids) view returns (uint256[])',
  'function claimedBatch(address player, uint256[] ids) view returns (bool[])',
  'function claimBatch(uint256[] ids)',
  'function openClaim() view returns (bool)',
  'function isApprovedForAll(address account, address operator) view returns (bool)',
  'function setApprovalForAll(address operator, bool approved)',
  'function royaltyInfo(uint256 id, uint256 salePrice) view returns (address, uint256)',
];
const MARKET_ABI = [
  'function list(address token, uint256 id, uint256 amount, uint256 price) returns (uint256)',
  'function buy(uint256 listingId, uint256 amount) payable',
  'function cancel(uint256 listingId)',
  'function updatePrice(uint256 listingId, uint256 price)',
  'function nextListingId() view returns (uint256)',
  'function feeBps() view returns (uint96)',
  'function getListings(uint256 fromId, uint256 count) view returns (uint256[] ids, tuple(address seller, address token, uint256 id, uint256 amount, uint256 price, bool active)[] rows)',
];

let readProvider: JsonRpcProvider | null = null;
const reader = () => (readProvider ??= new JsonRpcProvider(CHAIN.rpc, CHAIN.id, { staticNetwork: true }));
const readCollection = () => new Contract(ADDRESSES.collection, COLLECTION_ABI, reader());
const readMarket = () => new Contract(ADDRESSES.market, MARKET_ABI, reader());

export interface Artifact { kind: TokenKind; ref: string }

/** Which artifacts has this wallet already claimed on-chain? */
export async function claimedIds(address: string, ids: number[]): Promise<Set<number>> {
  if (!ids.length) return new Set();
  const flags: boolean[] = await readCollection().claimedBatch(address, ids);
  return new Set(ids.filter((_, i) => flags[i]));
}

/** Mint local artifacts to the connected wallet. Gasless via the relayer, or self-claim. */
export async function mintArtifacts(arts: Artifact[]): Promise<{ txHash: string | null; minted: number[]; already: number[] }> {
  const address = walletStore.get().address;
  if (!address) throw new Error('Connect a wallet first.');
  const ids = arts.map((a) => tokenIdFor(a.kind, a.ref)).filter((x): x is number => x !== null);
  actions.setChainStatus(arts, 'pending');
  try {
    let result: { txHash: string | null; minted: number[]; already: number[] };
    if (MINT_MODE === 'relayer') {
      const res = await fetch(`${CLAIM_API}/api/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address, tokenIds: ids }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Claim server error (${res.status})`);
      result = { txHash: body.txHash, minted: body.minted ?? [], already: body.alreadyClaimed ?? [] };
    } else {
      const done = await claimedIds(address, ids);
      const fresh = ids.filter((i) => !done.has(i));
      let txHash: string | null = null;
      if (fresh.length) {
        const c = new Contract(ADDRESSES.collection, COLLECTION_ABI, await getSigner());
        const tx = await c.claimBatch(fresh);
        txHash = (await tx.wait())?.hash ?? tx.hash;
      }
      result = { txHash, minted: fresh, already: ids.filter((i) => done.has(i)) };
    }
    actions.setChainStatus(arts, 'minted', { txHash: result.txHash ?? undefined, network: CHAIN.name, owner: address });
    return result;
  } catch (e) {
    actions.setChainStatus(arts, 'failed');
    throw e;
  }
}

/** Balances of every collectible for an address (id -> amount), only non-zero. */
export async function ownedTokens(address: string): Promise<Map<number, number>> {
  const bals: bigint[] = await readCollection().balanceOfBatch(ALL_TOKEN_IDS.map(() => address), ALL_TOKEN_IDS);
  const out = new Map<number, number>();
  bals.forEach((b, i) => { if (b > 0n) out.set(ALL_TOKEN_IDS[i], Number(b)); });
  return out;
}

export interface MarketListing { listingId: number; seller: string; tokenId: number; amount: number; priceWei: bigint; price: string }

export async function fetchListings(): Promise<MarketListing[]> {
  const m = readMarket();
  const next = Number(await m.nextListingId());
  const out: MarketListing[] = [];
  for (let from = 1; from < next; from += 200) {
    const [ids, rows] = await m.getListings(from, 200);
    rows.forEach((r: { seller: string; token: string; id: bigint; amount: bigint; price: bigint; active: boolean }, i: number) => {
      if (r.active && r.token.toLowerCase() === ADDRESSES.collection.toLowerCase())
        out.push({ listingId: Number(ids[i]), seller: r.seller, tokenId: Number(r.id), amount: Number(r.amount), priceWei: r.price, price: formatEther(r.price) });
    });
  }
  return out.reverse();
}

export async function marketFeeBps(): Promise<number> {
  return Number(await readMarket().feeBps());
}

export async function listToken(tokenId: number, amount: number, priceAvax: string) {
  const signer = await getSigner();
  const me = await signer.getAddress();
  const c = new Contract(ADDRESSES.collection, COLLECTION_ABI, signer);
  if (!(await c.isApprovedForAll(me, ADDRESSES.market))) await (await c.setApprovalForAll(ADDRESSES.market, true)).wait();
  const m = new Contract(ADDRESSES.market, MARKET_ABI, signer);
  const tx = await m.list(ADDRESSES.collection, tokenId, amount, parseEther(priceAvax));
  return (await tx.wait())?.hash as string;
}

export async function buyListing(l: MarketListing, amount = 1) {
  const m = new Contract(ADDRESSES.market, MARKET_ABI, await getSigner());
  const tx = await m.buy(l.listingId, amount, { value: l.priceWei * BigInt(amount) });
  return (await tx.wait())?.hash as string;
}

export async function cancelListing(listingId: number) {
  const m = new Contract(ADDRESSES.market, MARKET_ABI, await getSigner());
  const tx = await m.cancel(listingId);
  return (await tx.wait())?.hash as string;
}

export async function avaxBalance(address: string) {
  return formatEther(await reader().getBalance(address));
}

/** Friendly message from an ethers / wallet error. */
export function errorText(e: unknown): string {
  const x = e as { shortMessage?: string; reason?: string; message?: string; code?: string | number; info?: { error?: { message?: string } } };
  if (x?.code === 'ACTION_REJECTED' || x?.code === 4001) return 'You rejected the request in your wallet.';
  const msg = x?.reason ?? x?.shortMessage ?? x?.info?.error?.message ?? x?.message ?? String(e);
  if (/insufficient funds/i.test(msg)) return 'Not enough AVAX for this transaction (get test AVAX from the Fuji faucet).';
  return msg.length > 180 ? msg.slice(0, 180) + '…' : msg;
}
