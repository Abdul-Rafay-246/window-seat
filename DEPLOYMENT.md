# Deploying WINDOW SEAT: Vercel + Firebase + Avalanche Fuji

| Piece | Where it runs | What you need |
|---|---|---|
| The game (React + Phaser, plus NFT images and metadata in `/nft/`) | **Vercel** | A Vercel account (sign in with GitHub) |
| Gasless claim API (`functions/`) | **Firebase Cloud Functions** (2nd gen) | A Firebase project on the **Blaze** plan |
| NFT collection + marketplace contracts | **Avalanche Fuji C-Chain** | A wallet with test AVAX |

**Why Blaze:** Firebase only allows Cloud Functions, and calls from them to outside services like the Avalanche RPC, on the pay-as-you-go plan. Its free tier (2M calls a month) covers a demo, so expect $0. Set a budget alert to be safe.

---

## Values checklist

Fill these into `.env` at the project root. Copy it from `.env.example`; it is git-ignored.

| Value | Secret? | Where it comes from |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | **YES** | A *new* Core/MetaMask account → Export private key. Fund it with about 2 test AVAX from https://core.app/tools/testnet-faucet/ (Fuji C-Chain). |
| `RELAYER_PRIVATE_KEY` | **YES** | A second new account with about 1 test AVAX. It pays gas for players' mints. Goes into **Firebase Secret Manager**, not Vercel. |
| `TREASURY_ADDRESS` | no | Your *public* address (0x…) for marketplace fees and royalties |
| `NFT_BASE_URI` | no | `https://<your-vercel-app>.vercel.app/nft/` (known after step 1) |
| `GAME_URL` | no | `https://<your-vercel-app>.vercel.app` |
| `CLAIM_ALLOWED_ORIGINS` | no | `https://<your-vercel-app>.vercel.app` |
| Firebase project ID | no | Firebase console → Project settings |
| `PINATA_JWT` *(optional)* | **YES** | Only if you prefer IPFS for metadata |

Private keys only ever go in `.env` on your machine and in Firebase Secret Manager. Never put them in a `VITE_*` variable or in Vercel. Never commit them.

---

## Step 0: install

```bash
npm install
npm run chain:install          # contracts + local server + Firebase functions
```

## Step 1: put the game on Vercel (to get its URL)

1. https://vercel.com → **Add New… → Project** → import the GitHub repo `window-seat`.
2. Vercel reads `vercel.json` (Vite, `npm run build`, output `dist`). Click **Deploy**.
3. Note the URL, e.g. `https://window-seat.vercel.app`. The game already works there without blockchain.
4. In `.env` set:
   ```
   NFT_BASE_URI=https://window-seat.vercel.app/nft/
   GAME_URL=https://window-seat.vercel.app
   CLAIM_ALLOWED_ORIGINS=https://window-seat.vercel.app
   ```

## Step 2: NFT metadata

```bash
npm run nft:assets             # re-renders public/nft/*.json with your real URL
git add public/nft && git commit -m "NFT metadata for production URL" && git push
```

Vercel redeploys automatically, and `https://window-seat.vercel.app/nft/1.json` should now open. To use IPFS instead, set `PINATA_JWT` and run `npm run nft:pin`, which rewrites `NFT_BASE_URI`.

## Step 3: deploy the contracts to Fuji

```bash
npm run chain:test             # 14 tests
npm run chain:deploy           # deploys collection + market
npm run chain:verify           # optional: publish source on Snowtrace
npm run chain:seed             # optional: 10 demo listings in the Bazaar
```

`chain:deploy` writes:
- `VITE_COLLECTION_ADDRESS` and `VITE_MARKET_ADDRESS` into `.env`
- `functions/.env` (contract address, chain id, RPC, allowed origins) for Firebase
- `contracts/deployments/fuji.json`

It also grants the relayer wallet permission to mint.

## Step 4: deploy the claim API to Firebase

1. https://console.firebase.google.com → create a project → upgrade to **Blaze**.
2. Put the project ID in `.firebaserc` (replace `your-firebase-project-id`).
3. Then run:
   ```bash
   npm run firebase:login       # opens a browser to sign in to Google
   npm run firebase:secret      # paste RELAYER_PRIVATE_KEY when prompted (stored encrypted)
   npm run firebase:deploy      # builds and deploys functions/ as "api"
   ```
4. The function URL will be `https://us-central1-<project-id>.cloudfunctions.net/api`. Check it with:
   `https://us-central1-<project-id>.cloudfunctions.net/api/health`
   It should report `"relayerIsMinter": true` and a non-zero balance.

## Step 5: connect the game to the chain (Vercel env vars)

Vercel → Project → **Settings → Environment Variables**. Add these, copying the values from your `.env`:

| Name | Value |
|---|---|
| `VITE_CHAIN_ID` | `43113` |
| `VITE_RPC_URL` | `https://api.avax-test.network/ext/bc/C/rpc` |
| `VITE_EXPLORER_URL` | `https://testnet.snowtrace.io` |
| `VITE_COLLECTION_ADDRESS` | from `.env` |
| `VITE_MARKET_ADDRESS` | from `.env` |
| `VITE_CLAIM_API_URL` | `https://us-central1-<project-id>.cloudfunctions.net` *(no trailing `/api`)* |
| `VITE_MINT_MODE` | `relayer` |

Then **Deployments → … → Redeploy**. Open the game, go to the Bazaar, connect Core or MetaMask (it switches to Fuji), and mint.

---

## Testing everything locally first

```bash
npm run local:chain            # local chain
npm run local:deploy           # contracts + demo listings → .env.localchain
npm run firebase:emulate       # the real Firebase function, locally (project demo-window-seat)
npm run local:dev              # game on the local chain
```

For the emulator, create `functions/.env.demo-window-seat` (`COLLECTION_ADDRESS`, `CHAIN_ID=31337`, `RPC_URL=http://127.0.0.1:8545`) and `functions/.secret.local` (`RELAYER_PRIVATE_KEY=<a Hardhat test key>`). Both are git-ignored. Then set `VITE_CLAIM_API_URL=http://127.0.0.1:5001/demo-window-seat/us-central1` in `.env.localchain`. `npm run local:server` is an alternative to the emulator (same logic, plain Express).

## Troubleshooting

- **The faucet won't give AVAX.** Use the coupon field on the Core faucet, or hold a little mainnet AVAX on the same address.
- **Mint error "insufficient funds".** Top up the relayer wallet with Fuji AVAX.
- **CORS error in the browser.** `ALLOWED_ORIGINS` in `functions/.env` must exactly match your Vercel URL (`https://…`, no trailing slash). Redeploy the function after changing it.
- **The Bazaar says "not configured".** The `VITE_*` variables are missing on Vercel, or you didn't redeploy after adding them.
- **Wrong network in the wallet.** Use the "Switch to Avalanche Fuji" button in the Bazaar.
