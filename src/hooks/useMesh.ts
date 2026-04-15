import { useEffect } from 'react';
import { useMeshStore } from '../store/meshStore';
import { startScanning, stopScanning, requestBLEPermissions, startAdvertising, stopAdvertising, updateAdvertisedPacket } from '../ble/BLEManager';
import { relayPacket } from '../ble/MeshRouter';
import { useWalletStore } from '../store/walletStore';
import { getPendingRelayPackets } from '../ble/MeshRouter';
import NetInfo from '@react-native-community/netinfo';
import { flushPendingToGateway } from '../gateway/GatewaySync';

export function useMesh(relayEnabled: boolean) {
  const { appendEventLog, addToRelayBuffer, connectedPeers, setScanning, setConnectedPeers } = useMeshStore();
  const publicKey = useWalletStore(s => s.publicKey);

  // Gateway flush when connectivity is regained
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        flushPendingToGateway().catch(() => {});
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!relayEnabled || !publicKey) return;

    let mounted = true;

    requestBLEPermissions().then(async granted => {
      if (!granted || !mounted) return;

      setScanning(true);
      appendEventLog('BLE_SCAN: Started');
      appendEventLog('BLE_ADV: Peripheral advertising started');

      // Load pending packets to advertise from SQLite
      const pending = getPendingRelayPackets();
      const firstPacket = pending.length > 0 ? pending[0] : null;

      // Start Peripheral — advertise our buffered packets so other centrals can read them
      await startAdvertising(firstPacket, async (incomingPacket) => {
        if (!mounted) return;
        appendEventLog(`PKT_WRITTEN TTL:${incomingPacket.ttl} → RELAY`);
        addToRelayBuffer(incomingPacket);
        await relayPacket(incomingPacket, publicKey.slice(0, 16), connectedPeers);
        // Update advertised packet to the newly received one so we re-broadcast it
        await updateAdvertisedPacket(incomingPacket);
      });

      // Start Central — scan for other peripherals and read their packets
      startScanning(async (packet, device) => {
        if (!mounted) return;
        appendEventLog(`PKT_RECV ${packet.packetId.slice(0, 6)}... TTL:${packet.ttl} → FORWARD`);

        // Track discovered peer
        const currentPeers = useMeshStore.getState().connectedPeers;
        if (!currentPeers.includes(device.id)) {
          setConnectedPeers([...currentPeers, device.id]);
          appendEventLog(`PEER_DISC ${device.id.slice(0, 8)}...`);
        }

        addToRelayBuffer(packet);
        await relayPacket(packet, publicKey.slice(0, 16), connectedPeers);

        // Also update our advertised packet so other hops can pick it up
        await updateAdvertisedPacket(packet);
      });
    });

    return () => {
      mounted = false;
      stopScanning();
      stopAdvertising();
      setScanning(false);
      setConnectedPeers([]);
      appendEventLog('BLE_SCAN: Stopped');
      appendEventLog('BLE_ADV: Peripheral stopped');
    };
  }, [relayEnabled, publicKey]);
}
