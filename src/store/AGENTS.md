# AGENTS.md — src/store/

## `walletStore.getState()` vs `useWalletStore()`

`useWalletStore()` is a React hook — only call it inside React components or other hooks. For non-React contexts (e.g., `_layout.tsx`'s `init()` async function, or any module-level code), use `useWalletStore.getState()` to read state and `.getState().action()` to dispatch actions.

`useMesh.ts` uses `useMeshStore.getState().connectedPeers` inside a callback to avoid stale closure issues. This pattern is correct — prefer `getState()` inside async callbacks rather than capturing the value at hook invocation time.

## `meshStore.relayBuffer` is NOT the authoritative relay buffer

The authoritative store is the SQLite `relay_buffer` table. `meshStore.relayBuffer` is a UI-only in-memory mirror. It is populated via `addToRelayBuffer` in `useMesh` but is never trimmed or reconciled with SQLite. On app restart, `relayBuffer` is empty even if SQLite has pending packets.

Do not use `meshStore.relayBuffer` for any logic — use `getPendingRelayPackets()` from `MeshRouter` instead.

## `connectedPeers` holds BLE device IDs, not addresses

`connectedPeers: string[]` contains BLE device IDs (UUIDs on iOS, MAC addresses on Android). These are not wallet addresses. They are used as target IDs for `writePacketToDevice`.

## `pendingOutgoing` in walletStore reflects local ledger balance, not actual pending

`setPendingOutgoing` is called by `useTransactionQueue` after calling `getLedgerEntry(address)`. The value set is `entry.balance` — which is the `ledger` table's `balance` column (modified by `updatePendingOutgoing`). It is not the sum of `QUEUED_LOCAL` transactions. See `LedgerRepo.updatePendingOutgoing` for the actual accounting.

## `isInitialized` gates navigation in `_layout.tsx`

`_layout.tsx` does not check `isInitialized` directly — it checks `hasKeys()` and then calls `setWallet(...)` which sets `isInitialized: true`. Other screens that need to guard against uninitialized state can check `isInitialized` from `useWalletStore`.

## Event log format

Each entry: `[HH:MM:SS] MESSAGE` where the time is from `new Date().toLocaleTimeString()` — device locale-dependent. Do not parse these strings for logic. They are display-only.
