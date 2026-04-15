# AGENTS.md — src/hooks/

## `useTransactionQueue` is not used by `send.tsx`

`send.tsx` implements its own inline transaction flow (sign → store → build packet → insert relay_buffer). `useTransactionQueue` exists but is not imported by any screen. If you need to move the send logic into a hook, `useTransactionQueue` is the right place to extend — but be aware the current `send.tsx` also builds a `MeshPacket` and writes it to `relay_buffer`, which `useTransactionQueue` does not do.

## `useMesh` reads `connectedPeers` via `getState()` inside callbacks

```ts
const currentPeers = useMeshStore.getState().connectedPeers;
```

This is intentional. Inside the `startScanning` callback, using the hook-captured `connectedPeers` would be stale (the closure captures the value at effect initialization time). `getState()` always returns the live value.

## `useMesh` cleanup runs on `relayEnabled = false`

When the user toggles the relay switch off in `mesh.tsx`, `setRelayEnabled(false)` triggers the `useEffect` cleanup: `stopScanning()`, `stopAdvertising()`, `setScanning(false)`, `setConnectedPeers([])`. The BLE radios are properly torn down.

## `useBump` `callbackRef` pattern

```ts
const callbackRef = useRef(onBump);
callbackRef.current = onBump;
```

This is the standard pattern for non-stale callbacks in `useEffect` with stable deps. The ref assignment happens on every render (synchronously), so by the time `BumpDetector` fires the callback, `callbackRef.current` always points to the latest `onBump`. Without this, `onBump` would capture stale state from the render when `enabled` became `true`.

## `useWallet.refreshBalance` is synchronous SQLite

`getLedgerEntry` is a synchronous DB call. It blocks the JS thread briefly. Avoid calling it in tight loops or on every render — call it in response to user actions or focus events.

## `flushPendingToGateway` inside `useMesh` fires on every connectivity change

`NetInfo.addEventListener` fires whenever the network state changes, including on app foreground if the device was already connected. `flushPendingToGateway` is async and non-fatal, but it will run multiple times. It handles this gracefully (returns early if `relay_buffer` is empty), so multiple invocations are safe.
