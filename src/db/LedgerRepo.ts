import { db } from './schema';

export interface LedgerEntry {
  address: string;
  balance: string;
  last_sync: number;
  last_nonce: number;
}

export function upsertLedger(entry: LedgerEntry): void {
  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(address) DO UPDATE SET
       balance = excluded.balance,
       last_sync = excluded.last_sync,
       last_nonce = excluded.last_nonce`,
    entry.address,
    entry.balance,
    entry.last_sync,
    entry.last_nonce,
  );
}

export function getLedger(address: string): LedgerEntry | null {
  const rows = db.getAllSync(
    `SELECT * FROM ledger WHERE address = ? LIMIT 1`,
    address,
  ) as LedgerEntry[];
  return rows[0] ?? null;
}

export function getNextNonce(address: string): number {
  const entry = getLedger(address);
  return entry ? entry.last_nonce + 1 : 0;
}

export function updateBalance(address: string, balance: string, lastSync: number): void {
  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, ?, ?, 0)
     ON CONFLICT(address) DO UPDATE SET balance = excluded.balance, last_sync = excluded.last_sync`,
    address,
    balance,
    lastSync,
  );
}

export function incrementNonce(address: string): void {
  db.runSync(
    `INSERT INTO ledger (address, balance, last_sync, last_nonce)
     VALUES (?, '0', 0, 1)
     ON CONFLICT(address) DO UPDATE SET last_nonce = last_nonce + 1`,
    address,
  );
}
