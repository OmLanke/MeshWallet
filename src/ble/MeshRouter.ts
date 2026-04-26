import { useMeshStore } from '../store/meshStore';
import { MeshPacket, isPacketExpired } from './PacketCodec';
import {
  initMeshIdentity,
  startScanning,
  stopScanning,
  startAdvertising,
  stopAdvertising,
} from './BLEManager';
import { insertRelayPacket, updateTransactionStatus } from '../db/TransactionRepo';
import { RELAY_BUFFER_MAX } from '../../constants/ble';
import NetInfo from '@react-native-community/netinfo';
import { flushPendingToGateway } from '../gateway/GatewaySync';

const seenPeers = new Set<string>();

export function setMeshIdentity(pubKeyHex: string): void {
  // Pass the full pubKey to the SDK so peers can address messages to us by wallet pubKey.
  initMeshIdentity(pubKeyHex);
  console.log('[MeshRouter] identity set to', pubKeyHex.slice(0, 16) + '…');
}

function handleIncomingPacket(packet: MeshPacket): void {
  const store = useMeshStore.getState();

  // Deduplicate
  if (store.relayBuffer.some((p: MeshPacket) => p.packetId === packet.packetId)) {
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

  console.log('[MeshRouter] Accepting packet:', packet.packetId, 'ttl:', packet.ttl);

  store.addToRelayBuffer(packet);
  insertRelayPacket(packet.packetId, JSON.stringify(packet), packet.ttl);
  updateTransactionStatus(packet.packetId, 'IN_MESH');

  // If we have internet, flush straight to the RPC gateway.
  // Offline relay is handled natively by the mesh SDK.
  ;(async () => {
    try {
      const net = await NetInfo.fetch();
      if (net.isConnected === true && net.isInternetReachable !== false) {
        console.log('[MeshRouter] Online — flushing packet to gateway:', packet.packetId);
        await flushPendingToGateway();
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
  console.log('[MeshRouter] startMeshRelay — BLE mesh starting');

  startScanning(
    (packet, senderId) => {
      console.log('[MeshRouter] Packet received from', senderId.slice(0, 16), '— packetId:', packet.packetId);
      handleIncomingPacket(packet);
      if (!seenPeers.has(senderId)) {
        seenPeers.add(senderId);
        console.log('[MeshRouter] New mesh peer (via packet):', senderId.slice(0, 16), '— total peers:', seenPeers.size);
        useMeshStore.getState().setConnectedPeers([...seenPeers]);
      }
      if (onPacketForOurDevice) onPacketForOurDevice(packet);
    },
    (deviceId, _name, rssi) => {
      if (!seenPeers.has(deviceId)) {
        seenPeers.add(deviceId);
        console.log('[MeshRouter] New mesh peer (discovery):', deviceId.slice(0, 16), 'rssi:', rssi ?? 'n/a', '— total:', seenPeers.size);
        useMeshStore.getState().setConnectedPeers([...seenPeers]);
      }
    },
  );

  // startAdvertising ensures protocol.start() is called (already done by startScanning,
  // so this is effectively a no-op but kept for symmetry with the old design).
  startAdvertising(null, (written) => {
    console.log('[MeshRouter] Packet from peer (advertising path):', written.packetId);
    handleIncomingPacket(written);
  });
}

export function stopMeshRelay(): void {
  console.log('[MeshRouter] stopMeshRelay — cleaning up');
  stopScanning();
  stopAdvertising();
  seenPeers.clear();
  useMeshStore.getState().setConnectedPeers([]);
  useMeshStore.getState().setScanning(false);
}
