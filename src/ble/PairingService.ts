import { Platform } from 'react-native';
import { BUMP_PAIRING_WINDOW_MS } from '../../constants/ble';
import { startBumpDetection, stopBumpDetection } from '../sensors/BumpDetector';
import {
  initMeshIdentity,
  startAdvertising,
  stopAdvertising,
  updateAdvertisedPacket,
  stopScanning,
  scanForPeers,
} from './BLEManager';
import { getPublicKey } from '../crypto/KeyManager';
import { bytesToHex } from '@noble/hashes/utils';
import { MeshPacket } from './PacketCodec';

const PLATFORM = Platform.OS === 'ios' ? 'iOS' : 'Android';
const TAG = `[PairingService/${PLATFORM}]`;

type PeerFoundCallback = (deviceId: string, walletAddress: string | null) => void;

let pairingScanTimer: ReturnType<typeof setTimeout> | null = null;

export async function startPairingMode(onPeerFound: PeerFoundCallback): Promise<void> {
  const pubKey = await getPublicKey();
  if (!pubKey) throw new Error('No key pair initialized');

  const pubKeyHex = bytesToHex(pubKey);

  initMeshIdentity(pubKeyHex);
  console.log(TAG, 'startPairingMode — waiting for bump (pubKey prefix:', pubKeyHex.slice(0, 8), ')');

  startBumpDetection(() => {
    console.log(TAG, 'Bump callback fired — starting advertise + scan');

    if (pairingScanTimer) clearTimeout(pairingScanTimer);

    const pairingPacket: MeshPacket = {
      packetId: `pair-${Date.now()}-${pubKeyHex.slice(0, 8)}`,
      ttl: 1,
      senderPubKey: pubKeyHex,
      recipientPubKey: '',
      encryptedPayload: '',
      relayChain: [],
      createdAt: Date.now(),
    };
    console.log(TAG, 'Pairing packet id:', pairingPacket.packetId);

    startAdvertising(pairingPacket, () => {});
    updateAdvertisedPacket(pairingPacket);

    const windowMs = BUMP_PAIRING_WINDOW_MS * 3;
    console.log(TAG, 'Scan window:', windowMs, 'ms — scanning for peer now...');

    pairingScanTimer = setTimeout(() => {
      console.warn(TAG, 'Scan window EXPIRED — no peer found within', windowMs, 'ms');
      stopScanning();
      stopAdvertising();
    }, windowMs);

    scanForPeers((deviceId, walletAddress) => {
      console.log(TAG, 'PEER FOUND via scanForPeers — id:', deviceId, 'wallet:', walletAddress);
      if (pairingScanTimer) clearTimeout(pairingScanTimer);
      stopScanning();
      stopAdvertising();
      onPeerFound(deviceId, walletAddress);
    });
  });
}

export function stopPairingMode(): void {
  if (pairingScanTimer) {
    clearTimeout(pairingScanTimer);
    pairingScanTimer = null;
  }
  stopBumpDetection();
  stopScanning();
  stopAdvertising();
}

// Manual pairing: start advertising + scan immediately without requiring a bump.
export async function startManualPairing(onPeerFound: PeerFoundCallback): Promise<void> {
  const pubKey = await getPublicKey();
  if (!pubKey) throw new Error('No key pair initialized');

  const pubKeyHex = bytesToHex(pubKey);

  initMeshIdentity(pubKeyHex);
  console.log(TAG, 'startManualPairing — advertising + scanning immediately');
  console.log(TAG, 'startManualPairing — pubKey prefix:', pubKeyHex.slice(0, 12));

  if (pairingScanTimer) clearTimeout(pairingScanTimer);

  const pairingPacket: MeshPacket = {
    packetId: `pair-${Date.now()}-${pubKeyHex.slice(0, 8)}`,
    ttl: 1,
    senderPubKey: pubKeyHex,
    recipientPubKey: '',
    encryptedPayload: '',
    relayChain: [],
    createdAt: Date.now(),
  };
  console.log(TAG, 'Manual pairing packet id:', pairingPacket.packetId);

  // Fire advertising in the background — do NOT await it so scanning starts immediately.
  // On iOS, startAdvertising awaits waitForPoweredOn() internally which can take several
  // seconds; blocking here would prevent scanForPeers from running at all.
  startAdvertising(pairingPacket, () => {}).catch((err: any) => {
    console.warn(TAG, 'startManualPairing — advertising error (non-fatal):', err?.message ?? err);
  });

  const windowMs = 60_000; // 60 s window for manual mode
  console.log(TAG, 'startManualPairing — scan window', windowMs, 'ms, scanning for UUID...');
  pairingScanTimer = setTimeout(() => {
    console.warn(TAG, 'Manual scan window EXPIRED — no peer found within', windowMs, 'ms');
    stopScanning();
    stopAdvertising();
  }, windowMs);

  scanForPeers((deviceId, walletAddress) => {
    console.log(TAG, 'PEER FOUND (manual) — id:', deviceId, 'wallet:', walletAddress);
    if (pairingScanTimer) clearTimeout(pairingScanTimer);
    stopScanning();
    stopAdvertising();
    onPeerFound(deviceId, walletAddress);
  });
}
