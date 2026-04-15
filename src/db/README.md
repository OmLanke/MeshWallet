# src/db/ — SQLite Database Layer

Local persistence. Uses `expo-sqlite` v16 synchronous API exclusively. The DB is fully offline — no sync, no remote backup.

## Files

### `schema.ts`

Opens the database and defines the schema.

```ts
export const db = SQLite.openDatabaseSync('meinkampf.db');
```

**`initSchema(): void`** — Runs `CREATE TABLE IF NOT EXISTS` for all three tables via `db.execSync`. Called once in `_layout.tsx`.

#### Table: `transactions`

Stores every signed transaction created or received by this device.

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT PK | = `SignedTransaction.txId` (keccak256 hash) |
| `from_address` | TEXT | Sender Ethereum address |
| `to_address` | TEXT | Recipient Ethereum address |
| `amount` | TEXT | BTC amount as string |
| `nonce` | INTEGER | |
| `chain_id` | INTEGER | |
| `timestamp` | INTEGER | Unix ms from transaction creation |
| `signature` | TEXT | DER-encoded hex ECDSA signature |
| `status` | TEXT | `TxStatus` value; default `'QUEUED_LOCAL'` |
| `created_at` | INTEGER | Local device time at insertion (ms) |
| `tx_hash` | TEXT | Nullable; on-chain tx hash once broadcast |

#### Table: `relay_buffer`

Temporary mesh relay queue. Holds packets to be forwarded.

| Column | Type | Notes |
|---|---|---|
| `packet_id` | TEXT PK | = `MeshPacket.packetId` |
| `packet_bytes` | TEXT | JSON-encoded `MeshPacket` |
| `received_at` | INTEGER | Unix ms |
| `ttl` | INTEGER | Remaining hops; default 12 |
| `forwarded` | INTEGER | `0` = pending, `1` = forwarded to gateway |

#### Table: `ledger`

Per-address local balance and nonce state.

| Column | Type | Notes |
|---|---|---|
| `address` | TEXT PK | Ethereum address |
| `balance` | TEXT | Balance as string (BigInt-safe); default `'0'` |
| `last_sync` | INTEGER | Unix ms of last update |
| `last_nonce` | INTEGER | Most recently used nonce; default `0` |

---

### `TransactionRepo.ts`

CRUD for the `transactions` table.

#### Types

**`TxStatus`** — `'QUEUED_LOCAL' | 'IN_MESH' | 'GATEWAY_RECEIVED' | 'BROADCAST' | 'CONFIRMED' | 'FAILED'`

**`StoredTransaction extends SignedTransaction`**
```ts
{
  status: TxStatus;
  createdAt: number;    // ms
  txHash?: string;      // nullable
}
```

Note: `StoredTransaction` uses camelCase (`from`, `to`, `txId`, `createdAt`) even though the DB columns use snake_case (`from_address`, `to_address`, `id`, `created_at`). The mapping happens in the `rows.map(r => ...)` call inside each function.

#### Exports

**`addTransaction(tx: SignedTransaction): void`**
- `INSERT OR IGNORE` — silently no-ops if the txId already exists.
- Always inserts with `status = 'QUEUED_LOCAL'`.

**`updateTransactionStatus(txId, status, txHash?): void`**
- Updates `status` (and optionally `tx_hash`) for a given `id`.

**`getTransactionsByAddress(address): StoredTransaction[]`**
- Returns all rows where `from_address = address OR to_address = address`, ordered by `created_at DESC`.

**`getRecentTransactions(address, limit = 3): StoredTransaction[]`**
- Same query with `LIMIT ?`. Default 3. Used by `wallet.tsx` dashboard.

---

### `LedgerRepo.ts`

Manages the `ledger` table for balance and nonce tracking.

#### Types

**`LedgerEntry`**
```ts
{ address: string; balance: string; lastSync: number; lastNonce: number }
```

#### Exports

**`getLedgerEntry(address): LedgerEntry | null`**
- Simple `SELECT * FROM ledger WHERE address = ?`.

**`upsertLedgerEntry(address, balance, lastNonce): void`**
- `INSERT ... ON CONFLICT(address) DO UPDATE SET balance, last_sync, last_nonce`.

**`getNextNonce(address): number`**
- Reads current `lastNonce`, adds 1, persists back via `ON CONFLICT` upsert, returns the new value.
- Atomic in the SQLite sense (synchronous call on the main thread).

**`updatePendingOutgoing(address, amount, direction: 'add' | 'subtract'): void`**
- Reads current `balance`, applies `BigInt` arithmetic:
  - `'add'`: `current - delta` (a send reduces balance)
  - `'subtract'`: `current + delta` (a reversal/receive adds back)
- Clamps at `0n`. Persists via upsert.
- **Note**: The direction semantics are counterintuitive — `'add'` means "add a pending outgoing deduction" which reduces the displayed balance. See `useTransactionQueue` which calls this with `'add'` when queuing a send.
