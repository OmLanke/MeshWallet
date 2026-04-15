# src/ble/ — Bluetooth Low Energy Layer

Handles all BLE operations: central scanning, peripheral advertising, packet relay routing, and bump-triggered pairing.

## Files

### `BLEManager.ts`

Singleton BLE manager (`bleManager = new BleManager()`). All other modules import from this file.

#### Exports

**`requestBLEPermissions(): Promise<boolean>`**
- Android only. API < 31: requests `ACCESS_FINE_LOCATION`. API ≥ 31: requests `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE`. iOS always returns `true`.

**`startScanning(onPacketReceived: (packet, device) => void): void`**
- Starts BLE Central scan filtering on `BLE_SERVICE_UUID`, `allowDuplicates: true`.
- For each discovered device: connects (5s timeout), discovers services/characteristics, reads `BLE_RX_CHAR_UUID`, decodes the packet, fires `onPacketReceived`, then disconnects.
- BLE errors are silently swallowed (expected in mesh environment).

**`stopScanning(): void`**
- Stops the device scan.

**`writePacketToDevice(deviceId, packet): Promise<boolean>`**
- Connects to `deviceId`, discovers services, base64-encodes the packet, writes to `BLE_TX_CHAR_UUID` with response, disconnects.
- Returns `false` on any error.

**`startAdvertising(currentPacket, onPacketWritten): Promise<void>`**
- Creates a local GATT service with three characteristics: RX (readable/notify), TX (writable), ACK (readable/notify).
- Registers `onCharacteristicWriteRequest` listener on `BLE_TX_CHAR_UUID` — fires `onPacketWritten` when another central writes a packet.
- Calls `startAdvertising({ serviceUUIDs: [BLE_SERVICE_UUID], localName: 'MeinKampf', isConnectable: true })`.
- If `currentPacket` is non-null, immediately updates RX characteristic via `updateAdvertisedPacket`.
- Guards against double-start with `isAdvertising` flag.

**`updateAdvertisedPacket(packet): Promise<void>`**
- Updates the RX characteristic value so scanning centrals can read the latest packet.
- Called after each incoming relay to re-broadcast.

**`stopAdvertising(): Promise<void>`**
- Stops advertising and removes the service. Resets all peripheral state.

**`isCurrentlyAdvertising(): boolean`**
- Returns module-level `isAdvertising` flag.

#### Peripheral API note

The `react-native-ble-plx` v3 peripheral methods (`addService`, `startAdvertising`, `updateCharacteristicValue`, `stopAdvertising`, `removeService`, `onCharacteristicWriteRequest`) are not present in the TypeScript type definitions. They are accessed via `(bleManager as any)`.

---

### `PacketCodec.ts`

Encode/decode `MeshPacket` objects for BLE transmission.

#### `MeshPacket` interface

```ts
interface MeshPacket {
  packetId: string;          // UUID v4 hex
  ttl: number;               // max hops remaining; starts at MESH_DEFAULT_TTL (12)
  senderPubKey: string;      // hex-encoded uncompressed secp256k1 public key
  recipientPubKey: string;   // hex
  encryptedPayload: string;  // ECIES-encrypted SignedTransaction (see Encryptor.ts)
  relayChain: string[];      // pubkey prefixes of devices that have relayed this packet
  createdAt: number;         // Unix ms timestamp
}
```

#### Exports

**`encodePacket(packet): string`** — `JSON.stringify`. On-wire format is UTF-8 JSON, base64-encoded at the BLE layer.

**`decodePacket(raw): MeshPacket | null`** — `JSON.parse` with validation. Returns `null` if malformed or missing required fields.

**`decrementTTL(packet, myPubKeyPrefix): MeshPacket`** — Returns a new packet with `ttl - 1` and `myPubKeyPrefix` appended to `relayChain`. Does not mutate.

**`isPacketExpired(packet): boolean`** — Returns `true` if `packet.ttl <= 0`.

**`PacketStatus` type** — `'QUEUED_LOCAL' | 'IN_MESH' | 'GATEWAY_RECEIVED' | 'BROADCAST' | 'CONFIRMED' | 'FAILED'` (mirrors `TxStatus` in TransactionRepo).

---

### `MeshRouter.ts`

Packet relay logic using the SQLite `relay_buffer` table.

#### Exports

**`relayPacket(packet, myPubKeyPrefix, knownPeerDeviceIds): Promise<void>`**

Full relay pipeline:
1. Reject if `isPacketExpired(packet)`
2. Deduplicate — check `relay_buffer` for existing `packet_id`, return if found
3. Enforce capacity — check `COUNT(*)` against `RELAY_BUFFER_MAX` (50), drop if full
4. Call `decrementTTL(packet, myPubKeyPrefix)` to get `updated`
5. Reject again if `isPacketExpired(updated)`
6. Insert `updated` into `relay_buffer` (`INSERT OR IGNORE`)
7. `writePacketToDevice` for each peer in `knownPeerDeviceIds`

**`getPendingRelayPackets(): MeshPacket[]`**
- Returns all rows with `forwarded = 0`, decoded from `packet_bytes`.
- Null decodes are filtered out.

**`markPacketForwarded(packetId): void`**
- Sets `forwarded = 1` for the given `packet_id`.

---

### `PairingService.ts`

Bump-triggered peer discovery for the send flow.

#### Exports

**`startPairingMode(onPeerFound: (deviceId, peerPubKey) => void): Promise<void>`**
- Loads own public key, computes `myNonce = computePairingNonce(bytesToHex(pubKey))`
- Nonce formula: `${Math.floor(Date.now() / (PAIRING_NONCE_WINDOW_S * 1000))}-${deviceIdPrefix.slice(0, 8)}`
- On bump (from `startBumpDetection`): starts BLE scan for `BUMP_PAIRING_WINDOW_MS * 3` ms
- For each packet received: computes peer nonce from `packet.senderPubKey.slice(0, 16)`, compares to `myNonce`; on match calls `onPeerFound(device.id, packet.senderPubKey)`

**`stopPairingMode(): void`**
- Calls `stopBumpDetection()` + `stopScanning()`

#### Nonce matching limitation

Both devices must compute identical nonces, which requires `packet.senderPubKey.slice(0, 16) === bytesToHex(ownPubKey).slice(0, 8)`. In practice this means the pairing only succeeds when sender and receiver share the same first 8 hex chars of their public key — this is a bug/placeholder; production code should use HMAC-based nonces.
