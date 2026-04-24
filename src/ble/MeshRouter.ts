import { useMeshStore } from '../store/meshStore';
import { MeshPacket, decodePacket, decrementTTL, isPacketExpired } from './PacketCodec';
import { startScanning, stopScanning, writePacketToDevice, startAdvertising } from './BLEManager';
import { insertRelayPacket, updateTransactionStatus } from '../db/TransactionRepo';
import { RELAY_BUFFER_MAX } from '../../constants/ble';

let myPubKeyPrefix = '';

export function setMeshIdentity(pubKeyHex: string): void {
  myPubKeyPrefix = pubKeyHex.slice(0, 16);
}

function handleIncomingPacket(packet: MeshPacket): void {
  const store = useMeshStore.getState();

  // Deduplicate
  if (store.relayBuffer.some((p: import('../ble/PacketCodec').MeshPacket) => p.packetId === packet.packetId)) return;

  // Drop expired packets
  if (isPacketExpired(packet)) return;

  // Drop if relay buffer is full
  if (store.relayBuffer.length >= RELAY_BUFFER_MAX) return;

  // Store in relay buffer (memory + DB)
  store.addToRelayBuffer(packet);
  insertRelayPacket(packet.packetId, JSON.stringify(packet), packet.ttl);
  updateTransactionStatus(packet.packetId, 'IN_MESH');

  // Re-advertise with decremented TTL
  const relayed = decrementTTL(packet, myPubKeyPrefix);
  store.addToRelayBuffer(relayed);
}

export function startMeshRelay(onPacketForOurDevice?: (packet: MeshPacket) => void): void {
  const store = useMeshStore.getState();
  store.setScanning(true);

  startScanning((packet, _device) => {
    handleIncomingPacket(packet);
    if (onPacketForOurDevice) onPacketForOurDevice(packet);
  });

  // Start peripheral advertising
  const currentPacket = store.relayBuffer[0] ?? null;
  startAdvertising(currentPacket, (written) => {
    handleIncomingPacket(written);
  });
}

export function stopMeshRelay(): void {
  stopScanning();
  useMeshStore.getState().setScanning(false);
}
