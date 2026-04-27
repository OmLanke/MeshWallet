import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('meshwallet.db');

export function initSchema(): void {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      from_address TEXT NOT NULL,
      to_address TEXT NOT NULL,
      amount TEXT NOT NULL,
      nonce INTEGER NOT NULL,
      chain_id INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      signature TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'QUEUED_LOCAL',
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
      tx_hash TEXT
    );

    CREATE TABLE IF NOT EXISTS relay_buffer (
      packet_id TEXT PRIMARY KEY,
      packet_bytes TEXT NOT NULL,
      received_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
      ttl INTEGER NOT NULL DEFAULT 12,
      forwarded INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ledger (
      address TEXT PRIMARY KEY,
      balance TEXT NOT NULL DEFAULT '0',
      last_sync INTEGER NOT NULL DEFAULT 0,
      last_nonce INTEGER NOT NULL DEFAULT 0
    );
  `);
}
