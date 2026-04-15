# src/hooks/ — React Hooks

Four custom hooks. All follow React rules of hooks (only call inside components or other hooks).

## `useWallet.ts`

Thin wrapper around `walletStore` that adds a `refreshBalance()` function.

```ts
function useWallet(): {
  address: string | null;
  publicKey: string | null;
  balance: string;
  pendingOutgoing: string;
  isInitialized: boolean;
  refreshBalance: () => void;
}
```

**`refreshBalance()`** — Calls `getLedgerEntry(address)` synchronously and, if an entry exists, calls `setBalance(entry.balance)` on the store. No-ops if `address` is null or DB read fails.

---

## `useBump.ts`

React wrapper for `BumpDetector`. Starts/stops bump detection based on the `enabled` flag.

```ts
function useBump(onBump: () => void, enabled: boolean = false): void
```

- Uses a `callbackRef` to hold the latest `onBump` without restarting the detector on every render.
- `useEffect` depends on `[enabled]` — starts detection when `enabled` becomes `true`, stops it (via cleanup) when it becomes `false` or the component unmounts.
- The `callbackRef.current = onBump` line runs on every render, ensuring `BumpDetector`'s callback always calls the latest version of `onBump` without stale closure issues.

Used by: `receive.tsx` (bump receive toggle) and indirectly via `PairingService` (which calls `startBumpDetection` directly, not through this hook).

---

## `useMesh.ts`

Orchestrates the full BLE mesh relay loop. Called from `mesh.tsx` with a `relayEnabled` boolean.

```ts
function useMesh(relayEnabled: boolean): void
```

### What it does

**Always** (regardless of `relayEnabled`):
- Subscribes to `NetInfo.addEventListener` — calls `flushPendingToGateway()` whenever connectivity is detected.

**When `relayEnabled = true` and `publicKey` is set:**

1. Calls `requestBLEPermissions()`
2. On permission granted:
   - Sets `isScanning = true`, logs to event log
   - Loads pending relay packets from SQLite, takes the first one
   - Calls `startAdvertising(firstPacket, onPacketWritten)`:
     - On packet written by remote central: adds to relayBuffer store, calls `relayPacket`, calls `updateAdvertisedPacket`
   - Calls `startScanning(onPacketReceived)`:
     - On packet received: tracks new peers in `connectedPeers`, adds to relayBuffer store, calls `relayPacket`, calls `updateAdvertisedPacket`
3. Cleanup (on `relayEnabled = false` or unmount): `stopScanning`, `stopAdvertising`, `setScanning(false)`, `setConnectedPeers([])`, logs stop events

### Key dependency

`useEffect` deps are `[relayEnabled, publicKey]`. If `publicKey` changes (shouldn't happen normally), the effect re-runs.

---

## `useTransactionQueue.ts`

Signs and queues transactions to the local DB.

```ts
function useTransactionQueue(): {
  queueTransaction: (to: string, amount: string) => Promise<string | null>;
  getHistory: () => StoredTransaction[];
}
```

**`queueTransaction(to, amount)`**:
1. `getNextNonce(address)` — auto-increments and persists nonce
2. Builds `UnsignedTransaction` with `DEFAULT_CHAIN_ID` and `Date.now()` timestamp
3. `signTransaction(tx)` — async ECDSA sign
4. `addTransaction(signed)` — persists to SQLite
5. `updatePendingOutgoing(address, amount, 'add')` — deducts from local balance
6. Reads back `getLedgerEntry(address).balance` and calls `setPendingOutgoing` on walletStore
7. Returns `signed.txId` on success, `null` on any error

**`getHistory()`**: Returns `getTransactionsByAddress(address)` — all transactions for current address.

**Note**: `send.tsx` does NOT use `useTransactionQueue`. It implements its own inline signing + DB insert + packet-building flow. This hook is available but is not currently wired to any screen.
