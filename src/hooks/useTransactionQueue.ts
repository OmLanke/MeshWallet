import { useCallback } from 'react';
import { useWalletStore } from '../store/walletStore';
import { signTransaction, UnsignedTransaction } from '../crypto/Signer';
import { addTransaction, getTransactionsByAddress } from '../db/TransactionRepo';
import { DEFAULT_CHAIN_ID } from '../../constants/chain';
import { getLedgerEntry, getNextNonce, updatePendingOutgoing } from '../db/LedgerRepo';

export function useTransactionQueue() {
  const { address, publicKey, setPendingOutgoing } = useWalletStore();

  const queueTransaction = useCallback(async (to: string, amount: string): Promise<string | null> => {
    if (!address) return null;

    try {
      const nonce = getNextNonce(address);
      const tx: UnsignedTransaction = {
        from: address,
        to,
        amount,
        nonce,
        chainId: DEFAULT_CHAIN_ID,
        timestamp: Date.now(),
      };

      const signed = await signTransaction(tx);
      addTransaction(signed);
      updatePendingOutgoing(address, amount, 'add');

      // Refresh pending outgoing display
      const entry = getLedgerEntry(address);
      if (entry) setPendingOutgoing(entry.balance);

      return signed.txId;
    } catch {
      return null;
    }
  }, [address, setPendingOutgoing]);

  const getHistory = useCallback(() => {
    if (!address) return [];
    return getTransactionsByAddress(address);
  }, [address]);

  return { queueTransaction, getHistory };
}
