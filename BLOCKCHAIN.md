# WINDOW SEAT on Avalanche (Fuji testnet)

Every postcard and cabin item you earn in the game can become an **ERC-1155 NFT** on Avalanche, and be bought and sold for AVAX in the in-game **Bazaar** marketplace.

The game still works fully without a wallet. Progress is kept locally, and players mint whenever they want.

## What's in the box

| Part | Where | What it does |
|---|---|---|
| `WindowSeatCollectibles` | `contracts/contracts/` | ERC-1155 collection (180 tokens), ERC-2981 royalties, gasless relayer minting + optional self-claim, one claim per wallet per token |
| `WindowSeatMarket` | `contracts/contracts/` | Fixed-price AVAX marketplace: list / buy (partial fills) / reprice / cancel, marketplace fee + royalty split, non-custodial |
| NFT art + metadata | `scripts/nft/` → `public/nft/` | Renders each artifact's pixel art to PNG + metadata JSON; optional IPFS pinning via Pinata |
| Claim API | `functions/` (Firebase) · `server/` (local) | Mints for players with a relayer wallet, so players pay no gas |
| In-game Bazaar | `src/chain/`, `src/components/Bazaar.tsx` | Wallet connect (Core / MetaMask), Fuji network switch, Mint · My NFTs · Market · My listings |

**Token IDs:** postcards are `1–50` (one per city), and items are `1001–1130` (souvenirs, decorations, furniture, finishes). See `src/chain/tokens.ts`. Only ever *append* new cities or items to the data files, so existing IDs never shift.

## Accounts you need

1. **A deployer wallet** (Core or MetaMask → create a new account → export its private key). Fund it with free test AVAX from the faucet: https://core.app/tools/testnet-faucet/ (Fuji C-Chain). The faucet may ask for a small mainnet balance or a coupon code.
2. *(Optional)* **A separate relayer wallet** for the claim server, with a little test AVAX. If you leave it empty, the deployer wallet is used.
3. *(Optional)* **A Pinata account** (free) if you want metadata on IPFS rather than served from your game's URL.
4. **Hosting:** Vercel for the game and Firebase (Blaze plan) for the claim API. See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full production walkthrough.

## Plug and play: Fuji in 6 commands

```bash
# 0. install everything (game + contracts + server)
npm install
npm run chain:install

# 1. configure: copy the template and fill in DEPLOYER_PRIVATE_KEY (+ NFT_BASE_URI)
cp .env.example .env          # Windows: copy .env.example .env

# 2. render NFT images + metadata into public/nft/
npm run nft:assets

#    (optional) put them on IPFS instead of your web host. Needs PINATA_JWT; writes NFT_BASE_URI.
npm run nft:pin

# 3. test, then deploy both contracts to Fuji (writes the addresses into .env)
npm run chain:test
npm run chain:deploy

#    (optional) verify the source on Snowtrace, and seed a few demo listings
npm run chain:verify
npm run chain:seed

# 4. start the gasless claim server
npm run server

# 5. start the game. The Bazaar is now live.
npm run dev
```

`NFT_BASE_URI` must be a public URL that serves `public/nft/`, for example `https://your-game.vercel.app/nft/`, or the `ipfs://…/` value written by `nft:pin`. If you change it after deploying, run `npm run nft:assets` (to re-link the images) and then `npm run chain:set-base-uri`.

## Configuration (`.env`)

All settings live in **one** `.env` at the project root (template: `.env.example`).

| Variable | Secret? | Purpose |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | **yes** | Deploys the contracts and becomes their admin |
| `RELAYER_PRIVATE_KEY` | **yes** | Claim server's minting wallet (defaults to the deployer) |
| `FUJI_RPC_URL` | no | Fuji RPC (the public endpoint works) |
| `SNOWTRACE_API_KEY` | no | Contract verification |
| `NFT_BASE_URI` | no | Metadata base URL (`…/nft/` or `ipfs://CID/`) |
| `PINATA_JWT` | **yes** | Optional IPFS pinning |
| `ROYALTY_BPS`, `MARKET_FEE_BPS`, `TREASURY_ADDRESS` | no | 5% royalty, 2.5% fee, recipient |
| `OPEN_CLAIM` | no | Also let players self-claim (paying gas) |
| `PORT`, `CLAIM_ALLOWED_ORIGINS`, `CLAIM_MAX_PER_DAY` | no | Claim server settings: set origins to your game's URL |
| `VITE_*` | no (public) | Baked into the game: chain id, RPC, explorer, contract addresses, claim API URL, mint mode |

Only `VITE_*` variables reach the browser. Private keys stay in Hardhat and the claim server. `.env` is git-ignored.

**Production hosting:** set the same `VITE_*` values as environment variables on your static host (they are read at build time). On the server host, set `RELAYER_PRIVATE_KEY`, `VITE_COLLECTION_ADDRESS`, `VITE_CHAIN_ID`, `FUJI_RPC_URL` and `CLAIM_ALLOWED_ORIGINS`, and point `VITE_CLAIM_API_URL` at it.

## How minting works

- **Relayer (default, `VITE_MINT_MODE=relayer`).** The player connects a wallet and picks collectibles in *Bazaar → Mint*. The game posts `{address, tokenIds}` to `POST /api/claim`. The server checks the IDs are valid and unclaimed (one per wallet per token, with a daily cap) and calls `mintClaimBatch`. The player pays nothing.
- **Self-claim (`VITE_MINT_MODE=wallet`, needs `OPEN_CLAIM=true`).** The player calls `claimBatch` and pays a little gas. No server is needed.

**Note:** gameplay runs in the browser, so a determined user could fake progress and claim tokens. That's acceptable for a testnet demo. For mainnet, move puzzle validation server-side and have the server sign claims.

## Marketplace

Sellers approve the market once (`setApprovalForAll`). Tokens stay in their wallet until a sale. Buyers pay the exact price in AVAX. The contract then transfers the NFT and splits the payment:

- marketplace fee → treasury
- ERC-2981 royalty → creator
- the rest → seller

A listing that's no longer backed (because the seller moved the token away) simply fails to fill.

## Try it locally first (no keys, no faucet)

```bash
npm run local:chain      # terminal 1: local Hardhat chain (chain id 31337)
npm run local:deploy     # terminal 2: deploy + seed 10 demo listings, writes .env.localchain
npm run local:server     # terminal 3: claim server against the local chain
npm run local:dev        # terminal 4: the game, using .env.localchain
```

In your wallet, add the network `http://127.0.0.1:8545` (chain id 31337) and import one of the test private keys that `local:chain` prints. These keys are public; never use them on a real network.

## Contract addresses

After `npm run chain:deploy`, the addresses are saved to `contracts/deployments/fuji.json` and written into `.env`. Explorer: `https://testnet.snowtrace.io/address/<address>`.
