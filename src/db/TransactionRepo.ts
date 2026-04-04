import { db } from './schema';
import { SignedTransaction } from '../crypto/Signer';

export type TxStatus = 'QUEUED_LOCAL' | 'IN_MESH' | 'GATEWAY_RECEIVED' | 'BROADCAST' | 'CONFIRMED' | 'FAILED';

export interface StoredTransaction extends SignedTransaction {
  status: TxStatus;
  createdAt: number;
  txHash?: string;
}

export function addTransaction(tx: SignedTransaction): void {
  db.runSync(
    `INSERT OR IGNORE INTO transactions
      (id, from_address, to_address, amount, nonce, chain_id, timestamp, signature, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'QUEUED_LOCAL', ?)`,
    tx.txId,
    tx.from,
    tx.to,
    tx.amount,
    tx.nonce,
    tx.chainId,
    tx.timestamp,
    tx.signature,
    Date.now()
  );
}

export function updateTransactionStatus(txId: string, status: TxStatus, txHash?: string): void {
  if (txHash) {
    db.runSync(
      `UPDATE transactions SET status = ?, tx_hash = ? WHERE id = ?`,
      status, txHash, txId
    );
  } else {
    db.runSync(
      `UPDATE transactions SET status = ? WHERE id = ?`,
      status, txId
    );
  }
}

export function getTransactionsByAddress(address: string): StoredTransaction[] {
  const rows = db.getAllSync(
    `SELECT * FROM transactions WHERE from_address = ? OR to_address = ? ORDER BY created_at DESC`,
    address, address
  ) as Array<{
    id: string; from_address: string; to_address: string; amount: string;
    nonce: number; chain_id: number; timestamp: number; signature: string;
    status: TxStatus; created_at: number; tx_hash?: string;
  }>;

  return rows.map(r => ({
    txId: r.id,
    from: r.from_address,
    to: r.to_address,
    amount: r.amount,
    nonce: r.nonce,
    chainId: r.chain_id,
    timestamp: r.timestamp,
    signature: r.signature,
    status: r.status,
    createdAt: r.created_at,
    txHash: r.tx_hash,
  }));
}

export function getRecentTransactions(address: string, limit = 3): StoredTransaction[] {
  const rows = db.getAllSync(
    `SELECT * FROM transactions WHERE from_address = ? OR to_address = ?
     ORDER BY created_at DESC LIMIT ?`,
    address, address, limit
  ) as Array<{
    id: string; from_address: string; to_address: string; amount: string;
    nonce: number; chain_id: number; timestamp: number; signature: string;
    status: TxStatus; created_at: number; tx_hash?: string;
  }>;

  return rows.map(r => ({
    txId: r.id,
    from: r.from_address,
    to: r.to_address,
    amount: r.amount,
    nonce: r.nonce,
    chainId: r.chain_id,
    timestamp: r.timestamp,
    signature: r.signature,
    status: r.status,
    createdAt: r.created_at,
    txHash: r.tx_hash,
  }));
}
