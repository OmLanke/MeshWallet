import { Platform } from 'react-native';
import {
  initMeshIdentity,
  startAdvertising,
  stopAdvertising,
  updateAdvertisedPacket,
  stopScanning,
  scanForPeers,
} from './BLEManager';
import { deriveAddress, getPublicKey } from '../crypto/KeyManager';
import { bytesToHex } from '@noble/hashes/utils';
import { MeshPacket } from './PacketCodec';

const PLATFORM = Platform.OS === 'ios' ? 'iOS' : 'Android';
const TAG = `[PairingService/${PLATFORM}]`;

type PeerFoundCallback = (deviceId: string, walletAddress: string | null) => void;

interface DiscoveryOptions {
  windowMs?: number;
  stopOnFirst?: boolean;
}

let pairingScanTimer: ReturnType<typeof setTimeout> | null = null;
let discoveredPeerIds = new Set<string>();

export function stopPairingMode(): void {
  if (pairingScanTimer) {
    clearTimeout(pairingScanTimer);
    pairingScanTimer = null;
  }
  discoveredPeerIds.clear();
  stopScanning();
  stopAdvertising();
}

export async function startPeerDiscovery(
  onPeerFound: PeerFoundCallback,
  options?: DiscoveryOptions,
): Promise<void> {
  const pubKey = await getPublicKey();
  if (!pubKey) throw new Error('No key pair initialized');

  const pubKeyHex = bytesToHex(pubKey);
  const localWallet = deriveAddress(pubKey);
  const windowMs = options?.windowMs ?? 60_000;
  const stopOnFirst = options?.stopOnFirst ?? false;

  // Ensure old listeners / timers are gone before creating a new discovery session.
  stopPairingMode();

  initMeshIdentity(pubKeyHex);
  discoveredPeerIds = new Set<string>();

  console.log(TAG, 'startPeerDiscovery — advertising + scanning');
  console.log(TAG, 'startPeerDiscovery — pubKey prefix:', pubKeyHex.slice(0, 12));
  console.log(TAG, 'startPeerDiscovery — local wallet:', localWallet);
  console.log(TAG, 'startPeerDiscovery — windowMs:', windowMs, 'stopOnFirst:', stopOnFirst);

  const pairingPacket: MeshPacket = {
    packetId: `pair-${Date.now()}-${pubKeyHex.slice(0, 8)}`,
    ttl: 1,
    senderPubKey: pubKeyHex,
    recipientPubKey: '',
    encryptedPayload: '',
    relayChain: [],
    createdAt: Date.now(),
  };

  // Do not await advertising so peer scan can start immediately.
  startAdvertising(pairingPacket, () => {}).catch((err: any) => {
    console.warn(TAG, 'startPeerDiscovery — advertising error (non-fatal):', err?.message ?? err);
  });

  pairingScanTimer = setTimeout(() => {
    console.warn(TAG, 'Discovery window EXPIRED — no new peers within', windowMs, 'ms');
    stopPairingMode();
  }, windowMs);

  scanForPeers((deviceId, walletAddress) => {
    if (discoveredPeerIds.has(deviceId)) return;
    discoveredPeerIds.add(deviceId);

    console.log(TAG, 'PEER FOUND (discovery) — id:', deviceId, 'wallet:', walletAddress);
    onPeerFound(deviceId, walletAddress);

    if (!stopOnFirst) return;

    if (pairingScanTimer) {
      clearTimeout(pairingScanTimer);
      pairingScanTimer = null;
    }
    stopPairingMode();
  });
}

export async function startManualPairing(onPeerFound: PeerFoundCallback): Promise<void> {
  await startPeerDiscovery(onPeerFound, { windowMs: 60_000, stopOnFirst: true });
}
