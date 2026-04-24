import { useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWalletStore } from '../store/walletStore';
import { getLedger, updateBalance } from '../db/LedgerRepo';
import { getPendingOutgoingAmount } from '../db/TransactionRepo';
import { RPC_URL, RPC_FALLBACKS } from '../../constants/chain';

export function useWallet() {
  const { address, publicKey, balance, pendingOutgoing, isInitialized, setBalance, setPendingOutgoing } =
    useWalletStore();

  const refreshBalance = useCallback(async () => {
    if (!address) return;
    const urls = [RPC_URL, ...RPC_FALLBACKS];
    let lastError: unknown;
    for (const url of urls) {
      try {
        const provider = new ethers.JsonRpcProvider(url, 11155111, { staticNetwork: true });
        const wei = await provider.getBalance(address);
        const balanceWei = wei.toString();
        setBalance(balanceWei);
        updateBalance(address, balanceWei, Math.floor(Date.now() / 1000));
        return;
      } catch (err) {
        console.warn(`[useWallet] RPC ${url} failed:`, err);
        lastError = err;
      }
    }
    // All RPCs failed — fall back to last known DB value
    console.error('[useWallet] All RPCs failed, using cached balance:', lastError);
    const entry = getLedger(address);
    if (entry) setBalance(entry.balance);
  }, [address, setBalance]);

  const refreshPending = useCallback(() => {
    if (!address) return;
    const pending = getPendingOutgoingAmount(address);
    setPendingOutgoing(pending.toString());
  }, [address, setPendingOutgoing]);

  // Format balance from wei to ETH display
  const displayBalance = (() => {
    try {
      const wei = BigInt(balance);
      const pending = BigInt(pendingOutgoing);
      const available = wei >= pending ? wei - pending : 0n;
      return parseFloat(ethers.formatEther(available)).toFixed(6);
    } catch {
      return '0.000000';
    }
  })();

  const displayAddress = address
    ? `${address.slice(0, 6)}···${address.slice(-4)}`
    : null;

  useEffect(() => {
    refreshBalance();
    const id = setInterval(refreshBalance, 60_000);
    return () => clearInterval(id);
  }, [refreshBalance]);

  return {
    address,
    publicKey,
    displayAddress,
    balance,
    displayBalance,
    pendingOutgoing,
    isInitialized,
    refreshBalance,
    refreshPending,
  };
}
