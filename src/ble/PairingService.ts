import { BUMP_PAIRING_WINDOW_MS, PAIRING_NONCE_WINDOW_S } from '../../constants/ble';
import { startBumpDetection, stopBumpDetection } from '../sensors/BumpDetector';
import { startScanning, stopScanning } from './BLEManager';
import { getPublicKey } from '../crypto/KeyManager';
import { bytesToHex } from '@noble/hashes/utils';

type PeerFoundCallback = (deviceId: string, peerName: string) => void;

function computePairingNonce(pubKeyPrefix: string): string {
  const bucket = Math.floor(Date.now() / (PAIRING_NONCE_WINDOW_S * 1000));
  return `${bucket}-${pubKeyPrefix.slice(0, 8)}`;
}

let pairingScanTimer: ReturnType<typeof setTimeout> | null = null;

export async function startPairingMode(onPeerFound: PeerFoundCallback): Promise<void> {
  const pubKey = await getPublicKey();
  if (!pubKey) throw new Error('No key pair initialized');

  const _myNonce = computePairingNonce(bytesToHex(pubKey));

  startBumpDetection(() => {
    // On bump: begin active scan for peers within window
    if (pairingScanTimer) clearTimeout(pairingScanTimer);

    pairingScanTimer = setTimeout(() => {
      stopScanning();
    }, BUMP_PAIRING_WINDOW_MS * 3);

    startScanning((_packet, device) => {
      if (pairingScanTimer) clearTimeout(pairingScanTimer);
      stopScanning();
      onPeerFound(device.id, device.name ?? 'Unknown Device');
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
}
