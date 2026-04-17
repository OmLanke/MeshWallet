// ─────────────────────────────────────────────────────────────────────────────
// Get a free Project ID at https://cloud.walletconnect.com
// Replace the string below or set EXPO_PUBLIC_WC_PROJECT_ID in your .env file
// ─────────────────────────────────────────────────────────────────────────────
export const WC_PROJECT_ID =
  process.env.EXPO_PUBLIC_WC_PROJECT_ID ?? 'YOUR_WALLETCONNECT_PROJECT_ID';

export const SEPOLIA_CHAIN = {
  chainId: 11155111,
  name: 'Sepolia',
  currency: 'ETH',
  explorerUrl: 'https://sepolia.etherscan.io',
  rpcUrl: 'https://sepolia.drpc.org', // public — swap for Infura/Alchemy in prod
} as const;

export const ETHERSCAN_SEPOLIA = 'https://api-sepolia.etherscan.io/api';
