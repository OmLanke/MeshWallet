import { useWalletStore } from '../store/walletStore';
import { getPublicKey } from '../crypto/KeyManager';
import { bytesToHex } from '@noble/hashes/utils.js';
import { deriveAddress } from '../crypto/KeyManager';
import { getLedgerEntry } from '../db/LedgerRepo';

export function useWallet() {
  const { address, publicKey, balance, pendingOutgoing, isInitialized, setBalance } = useWalletStore();

  function refreshBalance() {
    if (!address) return;
    try {
      const entry = getLedgerEntry(address);
      if (entry) setBalance(entry.balance);
    } catch {
      // no-op
    }
  }

  return { address, publicKey, balance, pendingOutgoing, isInitialized, refreshBalance };
}
