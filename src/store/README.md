# src/store/ — Zustand Stores

Two Zustand v5 stores. No Redux, no React Context global state.

## `walletStore.ts`

Tracks the current wallet identity and balance.

### State

| Field | Type | Initial | Notes |
|---|---|---|---|
| `address` | `string \| null` | `null` | Ethereum-style address (`0x...`) |
| `publicKey` | `string \| null` | `null` | Hex-encoded uncompressed secp256k1 public key |
| `balance` | `string` | `'0'` | Local balance as string (BigInt-safe) |
| `pendingOutgoing` | `string` | `'0'` | Sum of queued outgoing deductions |
| `isInitialized` | `boolean` | `false` | True once `setWallet` is called |

### Actions

**`setWallet(address, publicKey)`** — Sets `address`, `publicKey`, and flips `isInitialized` to `true`. Called by `_layout.tsx` on startup and by `onboarding.tsx` after key generation.

**`setBalance(balance)`** — Updates the displayed balance string.

**`setPendingOutgoing(amount)`** — Updates the pending outgoing amount string.

### Export

`useWalletStore` — standard Zustand hook. Also accessible directly as `useWalletStore.getState()` for non-React contexts (used in `_layout.tsx` init).

---

## `meshStore.ts`

Tracks real-time BLE mesh state for UI display.

### State

| Field | Type | Initial | Notes |
|---|---|---|---|
| `relayBuffer` | `MeshPacket[]` | `[]` | In-memory copy of packets being relayed |
| `connectedPeers` | `string[]` | `[]` | BLE device IDs of discovered peers |
| `isScanning` | `boolean` | `false` | Whether BLE Central scan is active |
| `eventLog` | `string[]` | `[]` | Timestamped event strings, newest first, max 100 |

### Actions

**`addToRelayBuffer(packet)`** — Appends to `relayBuffer`. No deduplication.

**`removeFromRelayBuffer(packetId)`** — Filters out by `packetId`.

**`setConnectedPeers(peers)`** — Replaces the entire array.

**`setScanning(scanning)`** — Flips the scanning flag.

**`appendEventLog(message)`** — Prepends `[HH:MM:SS] message` and slices to 100 entries:
```ts
[`[${new Date().toLocaleTimeString()}] ${message}`, ...state.eventLog].slice(0, 100)
```
Newest entries are at index 0. The `mesh.tsx` screen renders `eventLog.slice(0, 8)`.

### Export

`useMeshStore` — Zustand hook. Also accessed as `useMeshStore.getState()` inside `useMesh` to read current `connectedPeers` without causing a re-render.
