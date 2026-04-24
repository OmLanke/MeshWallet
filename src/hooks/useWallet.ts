import { useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWalletStore } from '../store/walletStore';
import { getLedger, updateBalance } from '../db/LedgerRepo';
import { getPendingOutgoingAmount } from '../db/TransactionRepo';
import { RPC_URL } from '../../constants/chain';

export function useWallet() {
  const { address, publicKey, balance, pendingOutgoing, isInitialized, setBalance, setPendingOutgoing } =
    useWalletStore();

  const refreshBalance = useCallback(async () => {
    if (!address) return;
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const wei = await provider.getBalance(address);
      const balanceWei = wei.toString();
      setBalance(balanceWei);
      updateBalance(address, balanceWei, Math.floor(Date.now() / 1000));
    } catch {
      // Keep last known value from DB
      const entry = getLedger(address);
      if (entry) setBalance(entry.balance);
    }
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
