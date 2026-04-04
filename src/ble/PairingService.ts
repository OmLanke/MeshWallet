import { BUMP_PAIRING_WINDOW_MS, PAIRING_NONCE_WINDOW_S } from '../../constants/ble';
import { startBumpDetection, stopBumpDetection } from '../sensors/BumpDetector';
import { startScanning, stopScanning } from './BLEManager';
import { getPublicKey } from '../crypto/KeyManager';
import { bytesToHex } from '@noble/hashes/utils.js';

type PeerFoundCallback = (deviceId: string, peerPubKey: string) => void;

function computePairingNonce(deviceIdPrefix: string): string {
  const bucket = Math.floor(Date.now() / (PAIRING_NONCE_WINDOW_S * 1000));
  // Simple deterministic nonce — in production, use HMAC
  return `${bucket}-${deviceIdPrefix.slice(0, 8)}`;
}

export async function startPairingMode(onPeerFound: PeerFoundCallback): Promise<void> {
  const pubKey = await getPublicKey();
  if (!pubKey) throw new Error('No key pair initialized');

  const myNonce = computePairingNonce(bytesToHex(pubKey));

  startBumpDetection(() => {
    // On bump: begin active scan for matching nonce within time window
    const pairingScanTimeout = setTimeout(() => {
      stopScanning();
    }, BUMP_PAIRING_WINDOW_MS * 3);

    startScanning((packet, device) => {
      // Check if the incoming packet contains a matching pairing nonce class
      if (packet.senderPubKey && packet.ttl > 0) {
        const peerNonce = computePairingNonce(packet.senderPubKey.slice(0, 16));
        if (peerNonce === myNonce) {
          clearTimeout(pairingScanTimeout);
          stopScanning();
          onPeerFound(device.id, packet.senderPubKey);
        }
      }
    });
  });
}

export function stopPairingMode(): void {
  stopBumpDetection();
  stopScanning();
}
