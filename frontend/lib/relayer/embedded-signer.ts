import { ChainSignatureServer } from 'fakenet-signer';

import { getFullEnv } from '@/lib/config/env.config';

const SERVER_READY_DELAY_MS = 2000;

let activeServer: Promise<ChainSignatureServer | null> | null = null;
let activeUsers = 0;
let lastShutdown: Promise<void> = Promise.resolve();

async function startEmbeddedSigner(): Promise<ChainSignatureServer | null> {
  const env = getFullEnv();

  if (!env.MPC_ROOT_KEY) {
    console.log('[EmbeddedSigner] MPC_ROOT_KEY not set, using external signer');
    return null;
  }

  const solanaRpcUrl = process.env.NEXT_PUBLIC_HELIUS_RPC_URL;
  if (!solanaRpcUrl) {
    throw new Error('[EmbeddedSigner] NEXT_PUBLIC_HELIUS_RPC_URL environment variable is required for embedded signer mode');
  }

  console.log('[EmbeddedSigner] Starting embedded ChainSignatureServer...');

  const server = new ChainSignatureServer({
    solanaRpcUrl,
    solanaPrivateKey: env.RELAYER_PRIVATE_KEY,
    mpcRootKey: env.MPC_ROOT_KEY,
    evmRpcUrl: env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
    programId: env.NEXT_PUBLIC_CHAIN_SIGNATURES_PROGRAM_ID,
    isDevnet: true,
    verbose: false,
    bitcoinNetwork: 'testnet',
  });

  await server.start();
  await new Promise(resolve => setTimeout(resolve, SERVER_READY_DELAY_MS));

  console.log('[EmbeddedSigner] Server ready');

  return server;
}

async function stopEmbeddedSigner(
  starting: Promise<ChainSignatureServer | null>,
): Promise<void> {
  try {
    const server = await starting;
    if (!server) {
      return;
    }

    console.log('[EmbeddedSigner] Shutting down...');
    await server.shutdown();
  } catch (error) {
    console.error('[EmbeddedSigner] Shutdown error:', error);
  }
}

export async function withEmbeddedSigner<T>(
  fn: () => Promise<T>,
): Promise<T> {
  activeUsers++;
  activeServer ??= lastShutdown.then(startEmbeddedSigner);

  try {
    await activeServer;
    return await fn();
  } finally {
    activeUsers--;
    if (activeUsers === 0) {
      lastShutdown = stopEmbeddedSigner(activeServer);
      activeServer = null;
      await lastShutdown;
    }
  }
}
