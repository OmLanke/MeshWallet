import { db } from './schema';

export interface LedgerEntry {
  address: string;
  balance: string;
  lastSync: number;
  lastNonce: number;
}

export function getLedgerEntry(address: string): LedgerEntry | null {
  const row = db.getFirstSync(
    `SELECT * FROM ledger WHERE address = ?`,
    address
  ) as { address: string; balance: string; last_sync: number; last_nonce: number } | null;

  if (!row) return null;
  return {
    address: row.address,
    balance: row.balance,
    lastSync: row.last_sync,
    lastNonce: row.last_nonce,
  };
}

export function upsertLedgerEntry(address: string, balance: string, lastNonce: number): void {
  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(address) DO UPDATE SET balance = excluded.balance,
       last_sync = excluded.last_sync, last_nonce = excluded.last_nonce`,
    address, balance, Date.now(), lastNonce
  );
}

export function getNextNonce(address: string): number {
  const entry = getLedgerEntry(address);
  const next = (entry?.lastNonce ?? 0) + 1;
  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, '0', ?, ?)
     ON CONFLICT(address) DO UPDATE SET last_nonce = excluded.last_nonce`,
    address, Date.now(), next
  );
  return next;
}

/**
 * Add or subtract from pending outgoing amount (local UTXO-style tracking).
 */
export function updatePendingOutgoing(
  address: string,
  amount: string,
  direction: 'add' | 'subtract'
): void {
  const entry = getLedgerEntry(address);
  const current = BigInt(entry?.balance ?? '0');
  const delta = BigInt(amount);
  const updated = direction === 'add' ? current - delta : current + delta;
  const newBalance = updated < 0n ? '0' : updated.toString();

  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, ?, ?, 0)
     ON CONFLICT(address) DO UPDATE SET balance = excluded.balance`,
    address, newBalance, Date.now()
  );
}
