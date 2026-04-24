import { useCallback, useEffect, useState } from 'react';
import { getAllTransactions, getRecentTransactions } from '../db/TransactionRepo';
import type { Transaction } from '../db/TransactionRepo';

export function useTransactionQueue(limit?: number) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const refresh = useCallback(() => {
    const txs = limit ? getRecentTransactions(limit) : getAllTransactions();
    setTransactions(txs);
  }, [limit]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000); // poll every 5s
    return () => clearInterval(id);
  }, [refresh]);

  return { transactions, refresh };
}
