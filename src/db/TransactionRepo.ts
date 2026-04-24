import { db } from './schema';

export type TxStatus =
  | 'QUEUED_LOCAL'
  | 'IN_MESH'
  | 'GATEWAY_RECEIVED'
  | 'BROADCAST'
  | 'CONFIRMED'
  | 'FAILED';

export interface Transaction {
  id: string;
  from_address: string;
  to_address: string;
  amount: string;
  nonce: number;
  chain_id: number;
  timestamp: number;
  signature: string;
  status: TxStatus;
  created_at: number;
  tx_hash: string | null;
}

export function insertTransaction(tx: Omit<Transaction, 'created_at'>): void {
  db.runSync(
    `INSERT OR IGNORE INTO transactions
      (id, from_address, to_address, amount, nonce, chain_id, timestamp, signature, status, tx_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    tx.id,
    tx.from_address,
    tx.to_address,
    tx.amount,
    tx.nonce,
    tx.chain_id,
    tx.timestamp,
    tx.signature,
    tx.status,
    tx.tx_hash ?? null,
  );
}

export function updateTransactionStatus(id: string, status: TxStatus, txHash?: string): void {
  if (txHash) {
    db.runSync(
      `UPDATE transactions SET status = ?, tx_hash = ? WHERE id = ?`,
      status,
      txHash,
      id,
    );
  } else {
    db.runSync(`UPDATE transactions SET status = ? WHERE id = ?`, status, id);
  }
}

export function getAllTransactions(): Transaction[] {
  return db.getAllSync(
    `SELECT * FROM transactions ORDER BY created_at DESC`,
  ) as Transaction[];
}

export function getTransactionById(id: string): Transaction | null {
  const rows = db.getAllSync(
    `SELECT * FROM transactions WHERE id = ? LIMIT 1`,
    id,
  ) as Transaction[];
  return rows[0] ?? null;
}

export function getPendingOutgoingAmount(fromAddress: string): bigint {
  const rows = db.getAllSync(
    `SELECT amount FROM transactions WHERE from_address = ? AND status IN ('QUEUED_LOCAL','IN_MESH')`,
    fromAddress,
  ) as Array<{ amount: string }>;
  return rows.reduce((sum, r) => sum + BigInt(r.amount), 0n);
}

export function getRecentTransactions(limit = 3): Transaction[] {
  return db.getAllSync(
    `SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?`,
    limit,
  ) as Transaction[];
}

export function insertRelayPacket(packetId: string, packetBytes: string, ttl: number): void {
  db.runSync(
    `INSERT OR IGNORE INTO relay_buffer (packet_id, packet_bytes, ttl) VALUES (?, ?, ?)`,
    packetId,
    packetBytes,
    ttl,
  );
}
