# AGENTS.md — src/db/

## Synchronous API only

All DB calls use the `expo-sqlite` v16 synchronous API: `.execSync`, `.runSync`, `.getAllSync`, `.getFirstSync`. Do not use the async/Promise variants — they are not used anywhere in this codebase and mixing them will cause ordering issues.

## `db` is a module-level singleton

`schema.ts` exports `db = SQLite.openDatabaseSync('meinkampf.db')`. All repos import this same `db` object. Never open a second database handle.

## `initSchema` must be called before any repo function

`initSchema()` is called once in `_layout.tsx`. If you run any repo function before that call (e.g., in a module-level initializer), the tables won't exist and you'll get `no such table` errors.

## `StoredTransaction` uses camelCase, DB uses snake_case

The repo maps on read:

| DB column | JS field |
|---|---|
| `id` | `txId` |
| `from_address` | `from` |
| `to_address` | `to` |
| `chain_id` | `chainId` |
| `created_at` | `createdAt` |
| `tx_hash` | `txHash` |

When writing raw SQL, use snake_case. When working with the repo's return values, use camelCase.

## `updatePendingOutgoing` direction semantics are inverted from what you'd expect

`direction: 'add'` **reduces** `balance` (registers an outgoing spend). `direction: 'subtract'` **increases** `balance` (reverses a deduction). This is because `balance` in the `ledger` table tracks the current available amount, and adding a pending outgoing spend means the available balance goes down.

## `getNextNonce` is not thread-safe across JS and native threads

The nonce increment is synchronous and persisted immediately, but if two code paths call `getNextNonce` on the same address in the same JS event loop tick, they will get the same nonce. In practice, only one send flow runs at a time, so this is not a current issue.

## `addTransaction` uses `INSERT OR IGNORE`

Duplicate `txId` inserts are silently ignored. This protects against the relay path accidentally re-inserting a transaction it relayed but didn't originate. Always check that `txId` is set correctly before calling `addTransaction`.

## `relay_buffer.forwarded` is 0/1 integer, not boolean

SQLite has no native boolean. All queries use `WHERE forwarded = 0` or `SET forwarded = 1`. TypeScript sees these as `number`.
