// ---------------------------------------------------------------------------
// Collectible ownership abstraction.
//
// Everything the player owns (postcards, souvenirs, cabin items, tickets) is
// recorded as an OwnedCollectible in a ledger. The MVP ledger is local
// (persisted with the save in localStorage). A future on-chain adapter can
// implement the same interface and mint asynchronously in the background:
// gameplay never waits for a wallet, and nothing is ever lost if the chain is
// unavailable because the local record stays the source of truth for play.
// ---------------------------------------------------------------------------

export type CollectibleKind = 'postcard' | 'item' | 'ticket' | 'stamp';

export interface ChainStatus {
  status: 'local' | 'pending' | 'minted' | 'failed';
  network?: string;
  tokenId?: string;
  txHash?: string;
  owner?: string;
  updatedAt?: string;
}

export interface OwnedCollectible {
  uid: string; // stable local id
  kind: CollectibleKind;
  ref: string; // city id (postcard/stamp) or item id
  acquiredAt: string; // ISO timestamp
  source: string; // e.g. 'challenge:karachi'
  chain: ChainStatus;
}

export interface CollectibleLedger {
  readonly name: string;
  list(): OwnedCollectible[];
  owns(kind: CollectibleKind, ref: string): boolean;
  grant(kind: CollectibleKind, ref: string, source: string): OwnedCollectible | null;
  /** Optional: request a permanent (e.g. on-chain) copy. Never blocks gameplay. */
  requestPermanence?(uid: string): Promise<ChainStatus>;
}

let counter = 0;
export function makeUid(prefix: string) {
  counter = (counter + 1) % 1e6;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Local ledger operating on an array owned by the save file. */
export class LocalLedger implements CollectibleLedger {
  readonly name = 'Local journal (blockchain-ready)';
  constructor(private items: () => OwnedCollectible[], private commit: (next: OwnedCollectible[]) => void) {}
  list() {
    return this.items();
  }
  owns(kind: CollectibleKind, ref: string) {
    return this.items().some((o) => o.kind === kind && o.ref === ref);
  }
  grant(kind: CollectibleKind, ref: string, source: string) {
    if (kind !== 'ticket' && this.owns(kind, ref)) return null;
    const rec: OwnedCollectible = { uid: makeUid(kind), kind, ref, acquiredAt: new Date().toISOString(), source, chain: { status: 'local' } };
    this.commit([...this.items(), rec]);
    return rec;
  }
}
