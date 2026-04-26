import { useMeshStore } from '../store/meshStore';
import { MeshPacket, decodePacket, decrementTTL, isPacketExpired } from './PacketCodec';
import { startScanning, stopScanning, writePacketToDevice, startAdvertising } from './BLEManager';
import { insertRelayPacket, updateTransactionStatus } from '../db/TransactionRepo';
import { RELAY_BUFFER_MAX } from '../../constants/ble';
import NetInfo from '@react-native-community/netinfo';
import { flushPendingToGateway } from '../gateway/GatewaySync';

let myPubKeyPrefix = '';
const seenPeers = new Set<string>();

export function setMeshIdentity(pubKeyHex: string): void {
  myPubKeyPrefix = pubKeyHex.slice(0, 16);
}

function handleIncomingPacket(packet: MeshPacket): void {
  const store = useMeshStore.getState();

  // Deduplicate
  if (store.relayBuffer.some((p: import('../ble/PacketCodec').MeshPacket) => p.packetId === packet.packetId)) {
    console.log('[MeshRouter] Duplicate packet ignored:', packet.packetId);
    return;
  }

  // Drop expired packets
  if (isPacketExpired(packet)) {
    console.log('[MeshRouter] Expired packet dropped:', packet.packetId, '(ttl:', packet.ttl, ')');
    return;
  }

  // Drop if relay buffer is full
  if (store.relayBuffer.length >= RELAY_BUFFER_MAX) {
    console.warn('[MeshRouter] Relay buffer full — dropping packet:', packet.packetId);
    return;
  }

  console.log('[MeshRouter] Accepting packet:', packet.packetId, 'ttl:', packet.ttl, 'from:', packet.senderPubKey.slice(0, 16));

  // Store in relay buffer (memory + DB)
  store.addToRelayBuffer(packet);
  insertRelayPacket(packet.packetId, JSON.stringify(packet), packet.ttl);
  updateTransactionStatus(packet.packetId, 'IN_MESH');

  // Check internet: if reachable, flush to gateway; otherwise re-advertise through mesh
  ;(async () => {
    try {
      const net = await NetInfo.fetch();
      if (net.isConnected === true && net.isInternetReachable !== false) {
        // This relay node has internet — push straight to RPC
        console.log('[MeshRouter] Online — flushing packet to gateway:', packet.packetId);
        await flushPendingToGateway();
      } else {
        // Still offline — re-advertise with decremented TTL
        const relayed = decrementTTL(packet, myPubKeyPrefix);
        store.addToRelayBuffer(relayed);
        console.log('[MeshRouter] Offline — re-advertising packet:', relayed.packetId, 'ttl:', relayed.ttl);
      }
    } catch (err) {
      console.warn('[MeshRouter] Relay routing error:', err);
    }
  })();
}

export function startMeshRelay(onPacketForOurDevice?: (packet: MeshPacket) => void): void {
  const store = useMeshStore.getState();
  store.setScanning(true);
  seenPeers.clear();
  console.log('[MeshRouter] startMeshRelay — BLE scan + advertising starting');

  startScanning(
    (packet, device) => {
      console.log('[MeshRouter] Packet received from', device.id, '— packetId:', packet.packetId);
      handleIncomingPacket(packet);
      if (!seenPeers.has(device.id)) {
        seenPeers.add(device.id);
        console.log('[MeshRouter] New mesh peer (via packet):', device.id, '— total peers:', seenPeers.size);
        useMeshStore.getState().setConnectedPeers([...seenPeers]);
      }
      if (onPacketForOurDevice) onPacketForOurDevice(packet);
    },
    (deviceId, deviceName, rssi) => {
      // Count any device advertising our service UUID as a peer immediately,
      // before a full packet connect/decode completes.
      if (!seenPeers.has(deviceId)) {
        seenPeers.add(deviceId);
        console.log('[MeshRouter] New mesh peer (BLE advertisement):', deviceId, deviceName ?? '(no name)', 'rssi:', rssi, '— total:', seenPeers.size);
        useMeshStore.getState().setConnectedPeers([...seenPeers]);
      }
    },
  );

  // Start peripheral advertising
  const currentPacket = store.relayBuffer[0] ?? null;
  console.log('[MeshRouter] Advertising initial packet:', currentPacket?.packetId ?? '(none)');
  startAdvertising(currentPacket, (written) => {
    console.log('[MeshRouter] Packet written to us by remote central — packetId:', written.packetId);
    handleIncomingPacket(written);
  });
}

export function stopMeshRelay(): void {
  console.log('[MeshRouter] stopMeshRelay — cleaning up scan + peers');
  stopScanning();
  seenPeers.clear();
  useMeshStore.getState().setConnectedPeers([]);
  useMeshStore.getState().setScanning(false);
}
