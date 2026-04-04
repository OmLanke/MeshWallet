import { useEffect } from 'react';
import { useMeshStore } from '../store/meshStore';
import { startScanning, stopScanning, requestBLEPermissions } from '../ble/BLEManager';
import { relayPacket } from '../ble/MeshRouter';
import { useWalletStore } from '../store/walletStore';

export function useMesh(relayEnabled: boolean) {
  const { appendEventLog, addToRelayBuffer, connectedPeers, setScanning } = useMeshStore();
  const publicKey = useWalletStore(s => s.publicKey);

  useEffect(() => {
    if (!relayEnabled || !publicKey) return;

    let mounted = true;

    requestBLEPermissions().then(granted => {
      if (!granted || !mounted) return;

      setScanning(true);
      appendEventLog('BLE_SCAN: Started');

      startScanning(async (packet, device) => {
        if (!mounted) return;
        appendEventLog(`PKT RECV ${packet.packetId.slice(0, 6)}... TTL:${packet.ttl} → FORWARD`);
        addToRelayBuffer(packet);
        await relayPacket(packet, publicKey.slice(0, 16), connectedPeers);
      });
    });

    return () => {
      mounted = false;
      stopScanning();
      setScanning(false);
      appendEventLog('BLE_SCAN: Stopped');
    };
  }, [relayEnabled, publicKey]);
}
