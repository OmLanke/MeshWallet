import { ethers } from 'ethers';
import { SEPOLIA_CHAIN, ETHERSCAN_SEPOLIA } from '../constants/config';

// Singleton provider — reads from public Sepolia RPC (no wallet needed for reads)
let _provider: ethers.JsonRpcProvider | null = null;
function rpc(): ethers.JsonRpcProvider {
  if (!_provider) _provider = new ethers.JsonRpcProvider(SEPOLIA_CHAIN.rpcUrl, SEPOLIA_CHAIN.chainId, { staticNetwork: true });
  return _provider;
}

export async function getBalance(address: string): Promise<string> {
  const wei = await rpc().getBalance(address);
  return ethers.formatEther(wei);
}

export interface EthTx {
  hash: string;
  from: string;
  to: string;
  value: string;       // formatted ETH string
  timeStamp: number;
  isError: '0' | '1';
  functionName: string;
  confirmations: string;
}

export async function getTransactions(address: string): Promise<EthTx[]> {
  try {
    const url =
      `${ETHERSCAN_SEPOLIA}?module=account&action=txlist` +
      `&address=${address}&sort=desc&page=1&offset=25`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.status !== '1' || !Array.isArray(json.result)) return [];
    return json.result.map((tx: any) => ({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: ethers.formatEther(tx.value),
      timeStamp: parseInt(tx.timeStamp, 10),
      isError: tx.isError,
      functionName: tx.functionName,
      confirmations: tx.confirmations,
    }));
  } catch {
    return [];
  }
}

export function shortAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatEth(value: string | number, decimals = 4): string {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(n)) return '0.0000';
  return n.toFixed(decimals);
}

export function ethToUsd(ethAmount: string, priceUsd = 2307.5): string {
  const n = parseFloat(ethAmount || '0');
  return (n * priceUsd).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const SEPOLIA_CHAIN_ID = SEPOLIA_CHAIN.chainId;
