import { useSyncExternalStore } from 'react';
import { BrowserProvider } from 'ethers';
import { CHAIN } from './config';

// Minimal EIP-1193 wallet connection (Core, MetaMask, Rabby, ...), no extra libraries.

interface Eip1193 {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  on?(event: string, fn: (...a: unknown[]) => void): void;
  removeListener?(event: string, fn: (...a: unknown[]) => void): void;
}
declare global {
  interface Window { ethereum?: Eip1193; avalanche?: Eip1193 }
}

export interface WalletState { address: string | null; chainId: number | null; connecting: boolean; error: string | null }
let state: WalletState = { address: null, chainId: null, connecting: false, error: null };
const listeners = new Set<() => void>();
const set = (p: Partial<WalletState>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };

export const walletStore = {
  get: () => state,
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
export function useWallet() {
  return useSyncExternalStore(walletStore.subscribe, () => state);
}

export function injected(): Eip1193 | null {
  // Core wallet exposes window.avalanche; most others window.ethereum
  return window.ethereum ?? window.avalanche ?? null;
}
export const hasWallet = () => !!injected();
export const onRightChain = () => state.chainId === CHAIN.id;

let wired = false;
function wire(p: Eip1193) {
  if (wired || !p.on) return;
  wired = true;
  p.on('accountsChanged', (a) => set({ address: (a as string[])[0] ?? null }));
  p.on('chainChanged', (c) => set({ chainId: Number(c as string) }));
}

export async function connectWallet() {
  const p = injected();
  if (!p) { set({ error: 'No wallet found. Install Core (core.app) or MetaMask, then reload.' }); return; }
  set({ connecting: true, error: null });
  try {
    const accounts = (await p.request({ method: 'eth_requestAccounts' })) as string[];
    const chainId = Number((await p.request({ method: 'eth_chainId' })) as string);
    wire(p);
    set({ address: accounts[0] ?? null, chainId, connecting: false });
    if (chainId !== CHAIN.id) await switchChain();
  } catch (e) {
    set({ connecting: false, error: (e as { message?: string }).message ?? 'Wallet connection was rejected.' });
  }
}

/** Ask the wallet to switch to (or add) the game's network. */
export async function switchChain() {
  const p = injected();
  if (!p) return;
  const hex = '0x' + CHAIN.id.toString(16);
  try {
    await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] });
  } catch (e) {
    if ((e as { code?: number }).code === 4902 || String((e as Error).message).includes('Unrecognized')) {
      await p.request({
        method: 'wallet_addEthereumChain',
        params: [{ chainId: hex, chainName: CHAIN.name, nativeCurrency: CHAIN.currency, rpcUrls: [CHAIN.rpc], blockExplorerUrls: CHAIN.explorer ? [CHAIN.explorer] : [] }],
      });
    } else {
      set({ error: 'Please switch your wallet to ' + CHAIN.name + '.' });
      return;
    }
  }
  set({ chainId: Number((await p.request({ method: 'eth_chainId' })) as string), error: null });
}

export function disconnectWallet() {
  set({ address: null, error: null });
}

export async function getSigner() {
  const p = injected();
  if (!p) throw new Error('No wallet available.');
  if (!state.address) await connectWallet();
  if (state.chainId !== CHAIN.id) await switchChain();
  if (state.chainId !== CHAIN.id) throw new Error('Wrong network. Switch to ' + CHAIN.name + '.');
  return new BrowserProvider(p as never).getSigner();
}

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
