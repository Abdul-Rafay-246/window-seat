// Firebase Cloud Function: the WINDOW SEAT claim relayer.
//
// Deployed URL (2nd gen):  https://<region>-<project-id>.cloudfunctions.net/api
//   POST …/api/claim   { address, tokenIds }  -> mints to the player (gasless)
//   GET  …/api/health
// Set the game's VITE_CLAIM_API_URL to https://<region>-<project-id>.cloudfunctions.net
//
// Configuration:
//   - Secret (encrypted, Google Secret Manager):
//       firebase functions:secrets:set RELAYER_PRIVATE_KEY
//   - Params (functions/.env, written by `npm run chain:deploy`):
//       COLLECTION_ADDRESS, CHAIN_ID, RPC_URL, ALLOWED_ORIGINS, MAX_PER_DAY
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString, defineInt } from 'firebase-functions/params';
import { createClaimApp } from './claim-core';

const RELAYER_PRIVATE_KEY = defineSecret('RELAYER_PRIVATE_KEY');
const COLLECTION_ADDRESS = defineString('COLLECTION_ADDRESS', { description: 'WindowSeatCollectibles contract address' });
const CHAIN_ID = defineString('CHAIN_ID', { default: '43113', description: '43113 = Avalanche Fuji' });
const RPC_URL = defineString('RPC_URL', { default: 'https://api.avax-test.network/ext/bc/C/rpc' });
const ALLOWED_ORIGINS = defineString('ALLOWED_ORIGINS', { default: '*', description: 'Comma-separated game URLs allowed to call the API' });
const MAX_PER_DAY = defineInt('MAX_PER_DAY', { default: 250 });

const app = createClaimApp(() => ({
  chainId: Number(CHAIN_ID.value()),
  rpcUrl: RPC_URL.value(),
  collection: COLLECTION_ADDRESS.value(),
  relayerKey: RELAYER_PRIVATE_KEY.value(),
  allowedOrigins: ALLOWED_ORIGINS.value().split(',').map((s) => s.trim()).filter(Boolean),
  maxPerDay: MAX_PER_DAY.value(),
}));

export const api = onRequest(
  {
    secrets: [RELAYER_PRIVATE_KEY],
    region: 'us-central1',
    maxInstances: 1, // one relayer wallet -> one instance, so transaction nonces stay in order
    timeoutSeconds: 120,
    memory: '256MiB',
  },
  app,
);
