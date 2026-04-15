# AGENTS.md — src/ble/

## Peripheral API uses `(bleManager as any)` casts

Methods `addService`, `startAdvertising`, `updateCharacteristicValue`, `stopAdvertising`, `removeService`, and `onCharacteristicWriteRequest` are not in the `react-native-ble-plx` v3 TypeScript type definitions. They exist at runtime on physical devices. Always cast: `(bleManager as any).methodName(...)`. Do not attempt to add type declarations for these — they'll go stale with library updates.

## Central and peripheral modes run simultaneously in `useMesh`

`useMesh` calls both `startScanning` (central) and `startAdvertising` (peripheral) at the same time. The device is both a BLE central (scanning for peers) and a peripheral (broadcasting its own buffered packets). This is the intended mesh relay mode.

## `stopScanning` does not disconnect existing connections

`bleManager.stopDeviceScan()` stops the scan but does not cancel any in-progress connections. Connections from `startScanning` are short-lived (connect → read → disconnect) so there should be no lingering connections in practice.

## `writePacketToDevice` returns `false` on failure — callers must handle

`MeshRouter.relayPacket` calls `writePacketToDevice` for each peer and does not check the return value. Failed writes are silently discarded. This is intentional — mesh is best-effort.

## Pairing nonce matching is a known bug

`PairingService.startPairingMode` computes:
- Own nonce from `bytesToHex(ownPubKey).slice(0, 8)`
- Peer nonce from `packet.senderPubKey.slice(0, 16)` (which is twice as many chars)

These will only match if the first 8 chars of one happen to equal first 8 chars of the other. In a real deployment this should be replaced with HMAC-based time-bucketed nonces using a shared secret exchanged out-of-band. The current code is a functional placeholder.

## `relay_buffer` is SQLite, not the Zustand `relayBuffer`

`meshStore.relayBuffer` is an in-memory Zustand array used for UI display. The authoritative relay buffer is the SQLite `relay_buffer` table. `MeshRouter` writes/reads SQLite; `useMesh` also updates the Zustand store for UI rendering. They are not automatically in sync — the Zustand store is append-only via `addToRelayBuffer` and is never trimmed.

## BLE errors are silently swallowed everywhere

By design. Mesh environments are noisy. All `try/catch` blocks in `BLEManager` and `MeshRouter` silently continue. Do not add error toasts or re-throws from these paths.
