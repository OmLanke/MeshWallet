# src/gateway/ — Gateway Sync

Bridges the offline mesh to the Sepolia RPC when connectivity is available. Single file: `GatewaySync.ts`.

## What it does

1. Registers a background fetch task (`MEINKAMPF_GATEWAY_SYNC`) that runs every 15 seconds when the device has connectivity.
2. Provides a foreground flush function (`flushPendingToGateway`) for immediate use when the app detects connectivity.

Both paths share the same logic: pick unforwarded packets from `relay_buffer`, attempt to decrypt them with the device's private key, update transaction status to `BROADCAST` if decryption succeeds, and mark packets as forwarded.

## Exports

**`registerGatewayTask(): Promise<void>`**
- Calls `BackgroundFetch.registerTaskAsync(GATEWAY_TASK, { minimumInterval: 15, stopOnTerminate: false, startOnBoot: true })`.
- Wraps the call in `try/catch` — if the task is already registered, it throws and that is silently ignored.
- Called once in `_layout.tsx`.

**`flushPendingToGateway(): Promise<void>`**
- Foreground version. Called from `useMesh` via a `NetInfo.addEventListener` when `isConnected` transitions to `true`.
- Processes up to 20 unforwarded packets per call (background task processes up to 10).

## Sync algorithm (both paths)

```
1. Check NetInfo.isConnected — abort if offline
2. SELECT * FROM relay_buffer WHERE forwarded = 0 LIMIT N
3. For each packet:
   a. decodePacket(packet_bytes)
   b. updateTransactionStatus(packetId, 'GATEWAY_RECEIVED')
   c. SET forwarded = 1
   d. If we have a private key AND packet has an encryptedPayload:
      - decryptFromSender(encryptedPayload, privKeyHex)
      - JSON.parse(decrypted) → signedTx
      - If signedTx.signature exists: updateTransactionStatus(packetId, 'BROADCAST')
```

## Prototype limitations

- **Does not encode a real EIP-1559 transaction.** The broadcast step only marks the status — it does not send anything to `RPC_URL`.
- `ethers.JsonRpcProvider(RPC_URL)` is imported and instantiated but the `provider` object is never used to broadcast anything.
- The `GATEWAY_ACK_PREFIX` constant (`'GWACK'`) is never used.

## Task name

`'MEINKAMPF_GATEWAY_SYNC'` — must match between `TaskManager.defineTask(...)` and `BackgroundFetch.registerTaskAsync(...)`. The task definition runs at module evaluation time (top-level `TaskManager.defineTask` call), so this file must be imported before any task registration attempt.
