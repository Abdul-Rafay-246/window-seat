// Public, build-time chain configuration (VITE_* values from .env).
// Never put private keys in VITE_* variables: everything here ships to the browser.

const e = import.meta.env;
const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

export const CHAIN = {
  id: num(e.VITE_CHAIN_ID, 43113),
  get isFuji() { return this.id === 43113; },
  get name() { return this.id === 43113 ? 'Avalanche Fuji Testnet' : this.id === 31337 ? 'Local Hardhat' : `Chain ${this.id}`; },
  rpc: (e.VITE_RPC_URL as string) || 'https://api.avax-test.network/ext/bc/C/rpc',
  explorer: (e.VITE_EXPLORER_URL as string | undefined) ?? 'https://testnet.snowtrace.io',
  currency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 },
};

export const ADDRESSES = {
  collection: ((e.VITE_COLLECTION_ADDRESS as string) || '').trim(),
  market: ((e.VITE_MARKET_ADDRESS as string) || '').trim(),
};

export const CLAIM_API = ((e.VITE_CLAIM_API_URL as string) || '').replace(/\/$/, '');
/** 'relayer' = gasless minting through the claim server; 'wallet' = players self-claim and pay gas. */
export const MINT_MODE: 'relayer' | 'wallet' = (e.VITE_MINT_MODE as string) === 'wallet' || !CLAIM_API ? 'wallet' : 'relayer';

export const chainEnabled = /^0x[0-9a-fA-F]{40}$/.test(ADDRESSES.collection) && /^0x[0-9a-fA-F]{40}$/.test(ADDRESSES.market);

export const explorerTx = (hash: string) => (CHAIN.explorer ? `${CHAIN.explorer}/tx/${hash}` : '');
export const explorerAddress = (a: string) => (CHAIN.explorer ? `${CHAIN.explorer}/address/${a}` : '');
export const explorerToken = (id: number) => (CHAIN.explorer ? `${CHAIN.explorer}/nft/${ADDRESSES.collection}/${id}` : '');
