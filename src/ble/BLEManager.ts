/**
 * BLEManager.ts — BLE mesh layer
 *
 * Transport: @offline-protocol/mesh-sdk
 *   Wraps a singleton OfflineProtocol instance.
 *   Central + peripheral (BLE advertising + GATT server) are handled automatically
 *   by the native SDK — no separate advertiser library needed.
 *
 * Public API is kept compatible with the old ble-plx / ble-advertiser surface so
 * MeshRouter and PairingService need only minimal changes.
 */

import { OfflineProtocol, MessageReceivedEvent, NeighborDiscoveredEvent } from '@offline-protocol/mesh-sdk';
import { Platform, PermissionsAndroid } from 'react-native';
import { computeAddress } from 'ethers';
import { encodePacket, decodePacket, MeshPacket } from './PacketCodec';

const TAG = '[BLEManager]';

// ── Identity ──────────────────────────────────────────────────────────────────

let _myUserId = 'mkwallet-anon';
let _protocol: OfflineProtocol | null = null;
let _started = false;
let _startPromise: Promise<void> | null = null;

/**
 * Set the wallet identity (full pubKeyHex) that the SDK advertises as this
 * device's userId.  Must be called before startScanning / startAdvertising.
 * If the protocol is already running it is stopped and recreated on next use.
 */
export function initMeshIdentity(userId: string): void {
  if (_myUserId === userId) return; // no change — don't restart
  if (_started || _startPromise) {
    console.log(TAG, 'initMeshIdentity — stopping existing protocol before identity change');
    _startPromise = null;
    _protocol?.stop().catch(() => {});
    _protocol = null;
    _started = false;
  }
  _myUserId = userId;
  console.log(TAG, 'initMeshIdentity — userId set to', userId.slice(0, 16) + '…');
}

function getProtocol(): OfflineProtocol {
  if (!_protocol) {
    _protocol = new OfflineProtocol({
      appId: 'meinkampf-wallet',
      userId: _myUserId,
    });
  }
  return _protocol;
}

async function ensureStarted(): Promise<void> {
  if (_started) return;
  // Concurrent-call guard: if a start() is already in flight, wait for it.
  if (_startPromise) {
    await _startPromise;
    return;
  }
  _startPromise = getProtocol()
    .start()
    .then(() => {
      _started = true;
      _startPromise = null;
      console.log(TAG, 'ensureStarted — protocol started, userId:', _myUserId.slice(0, 16) + '…');
    })
    .catch((err: unknown) => {
      _startPromise = null;
      throw err;
    });
  await _startPromise;
}

// ── Permissions ───────────────────────────────────────────────────────────────

export async function requestBLEPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const apiLevel = parseInt(String(Platform.Version), 10);

  if (apiLevel < 31) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Location Permission Required',
        message:
          'MeinKampf uses Bluetooth to find nearby wallets. ' +
          'Android requires location access for Bluetooth scanning.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    const ok = granted === PermissionsAndroid.RESULTS.GRANTED;
    console.log(TAG, 'ACCESS_FINE_LOCATION:', ok ? 'GRANTED' : 'DENIED');
    return ok;
  }

  const results = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
  ]);

  const allGranted = Object.values(results).every(
    (r) => r === PermissionsAndroid.RESULTS.GRANTED,
  );
  console.log(TAG, 'BLE permissions:', allGranted ? 'ALL GRANTED' : 'SOME DENIED');
  return allGranted;
}

// waitForPoweredOn is a no-op — the SDK manages BT state internally.
export async function waitForPoweredOn(_timeoutMs = 10_000): Promise<void> {}

// ── Scan ──────────────────────────────────────────────────────────────────────

/**
 * Start BLE scanning and advertising.
 *
 * @param onPacketReceived  Called for every decoded MeshPacket received; second
 *                          argument is the sender's userId (their wallet pubKeyHex).
 * @param onDeviceSeen      Called for every newly-discovered BLE neighbor.
 */
export function startScanning(
  onPacketReceived: (packet: MeshPacket, senderId: string) => void,
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void,
): void {
  (async () => {
    try {
      await requestBLEPermissions();
      const protocol = getProtocol();

      // Register message handler — replaces any previously registered one.
      protocol.removeAllListeners('message_received');
      protocol.on('message_received', (event: MessageReceivedEvent) => {
        const packet = decodePacket(event.content);
        if (packet) {
          console.log(TAG, 'message_received — packetId:', packet.packetId, 'from:', event.sender.slice(0, 16) + '…');
          onPacketReceived(packet, event.sender);
        } else {
          console.warn(TAG, 'message_received — failed to decode content from:', event.sender.slice(0, 16));
        }
      });

      if (onDeviceSeen) {
        protocol.removeAllListeners('neighbor_discovered');
        protocol.on('neighbor_discovered', (event: NeighborDiscoveredEvent) => {
          console.log(TAG, 'neighbor_discovered —', event.peer_id.slice(0, 16) + '…', 'rssi:', event.rssi ?? 'n/a', 'transport:', event.transport);
          onDeviceSeen(event.peer_id, null, event.rssi ?? null);
        });
      }

      await ensureStarted();
    } catch (err: any) {
      console.error(TAG, 'startScanning — failed:', err?.message ?? err);
    }
  })();
}

export function stopScanning(): void {
  console.log(TAG, 'stopScanning');
  if (_protocol && _started) {
    _protocol.removeAllListeners('message_received');
    _protocol.removeAllListeners('neighbor_discovered');
    _protocol.stop().catch((e: unknown) => {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(TAG, 'stop error:', msg);
    });
    _started = false;
  }
}

// ── Advertising ───────────────────────────────────────────────────────────────
//
// Advertising happens automatically when protocol.start() is called.
// The packet / onWritten arguments are kept for API compatibility but are not
// needed — incoming packets arrive via the message_received event registered
// by startScanning.

export async function startAdvertising(
  _currentPacket: MeshPacket | null,
  _onPacketWritten: (packet: MeshPacket) => void,
): Promise<void> {
  try {
    await requestBLEPermissions();
    await ensureStarted();
    console.log(TAG, 'startAdvertising — protocol running (advertising is automatic)');
  } catch (err: any) {
    console.error(TAG, 'startAdvertising — failed:', err?.message ?? err);
  }
}

// Advertising is coupled to the protocol lifecycle; stopScanning() handles shutdown.
export async function stopAdvertising(): Promise<void> {}

// No-op: the SDK handles routing and peer-to-peer delivery internally.
export async function updateAdvertisedPacket(_packet: MeshPacket): Promise<void> {}

// ── Write ─────────────────────────────────────────────────────────────────────

/**
 * Send a MeshPacket to a specific peer by their userId (wallet pubKeyHex).
 * The SDK routes through the mesh if the peer is not directly connected.
 */
export async function writePacketToDevice(
  deviceId: string,
  packet: MeshPacket,
): Promise<boolean> {
  try {
    console.log(TAG, 'writePacketToDevice —>', deviceId.slice(0, 16) + '…', 'packetId:', packet.packetId);
    await getProtocol().sendMessage({
      recipient: deviceId,
      content: encodePacket(packet),
    });
    return true;
  } catch (err: any) {
    console.warn(TAG, 'writePacketToDevice — failed for', deviceId.slice(0, 16), ':', err?.message ?? err);
    return false;
  }
}

// ── Peer scan (for pairing) ───────────────────────────────────────────────────

/**
 * Register a callback that fires every time a new BLE neighbor is discovered.
 * Unlike startScanning, this does NOT register a message handler.
 * Starts the protocol if not already running.
 */
export function scanForPeers(
  onDeviceFound: (deviceId: string, walletAddress: string | null) => void,
): void {
  (async () => {
    try {
      await requestBLEPermissions();
      const protocol = getProtocol();
      protocol.on('neighbor_discovered', (event: NeighborDiscoveredEvent) => {
        console.log(TAG, 'scanForPeers — peer found:', event.peer_id.slice(0, 16) + '…');

        // Pairing requires peers that advertise a full uncompressed secp256k1
        // public key (130 hex chars, starts with "04") as userId.
        const peerId = event.peer_id;
        const isWalletPubKey = /^04[0-9a-fA-F]{128}$/.test(peerId);
        if (!isWalletPubKey) {
          console.log(TAG, 'scanForPeers — skipping non-wallet peer id:', peerId.slice(0, 16) + '…');
          return;
        }

        let walletAddress: string | null = null;
        try {
          walletAddress = computeAddress('0x' + peerId);
        } catch {
          // Should be rare after prevalidation; still guard against malformed input.
        }

        onDeviceFound(peerId, walletAddress);
      });
      await ensureStarted();
    } catch (err: any) {
      console.error(TAG, 'scanForPeers — failed:', err?.message ?? err);
    }
  })();
}
