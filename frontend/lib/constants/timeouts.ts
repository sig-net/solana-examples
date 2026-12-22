// The embedded signer answers only after Ethereum finality. Vercel stops
// functions at 300s, so the longer waits apply only outside it.
const waitsForFinality = !!process.env.MPC_ROOT_KEY && !process.env.VERCEL;
const MPC_EVENT_TIMEOUT = waitsForFinality ? 1_800_000 : 300_000;

export const TIMEOUTS = {
  MPC_EVENT_LISTENER: MPC_EVENT_TIMEOUT,
  MPC_EVENT_WRAPPER: MPC_EVENT_TIMEOUT,
  ETHEREUM_RECEIPT: 180_000,
  BALANCE_POLLING: 300_000,
  SOLANA_CONFIRMATION: 120_000,
  // Deadline before Vercel's maxDuration (300s) to save state gracefully
  FUNCTION_DEADLINE: waitsForFinality ? 2_500_000 : 270_000,
} as const;
