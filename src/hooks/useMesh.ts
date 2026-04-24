import { useCallback } from 'react';
import { useMeshStore } from '../store/meshStore';
import { startMeshRelay, stopMeshRelay } from '../ble/MeshRouter';

export function useMesh() {
  const { relayBuffer, connectedPeers, isScanning, relayEnabled, events, setRelayEnabled } =
    useMeshStore();

  const enableRelay = useCallback(() => {
    setRelayEnabled(true);
    startMeshRelay();
    useMeshStore.getState().addEvent({ type: 'received', message: 'Mesh relay enabled' });
  }, [setRelayEnabled]);

  const disableRelay = useCallback(() => {
    setRelayEnabled(false);
    stopMeshRelay();
    useMeshStore.getState().addEvent({ type: 'forwarded', message: 'Mesh relay disabled' });
  }, [setRelayEnabled]);

  const toggleRelay = useCallback(() => {
    if (relayEnabled) {
      disableRelay();
    } else {
      enableRelay();
    }
  }, [relayEnabled, enableRelay, disableRelay]);

  return {
    relayBuffer,
    connectedPeers,
    isScanning,
    relayEnabled,
    events,
    enableRelay,
    disableRelay,
    toggleRelay,
    relayBufferCount: relayBuffer.length,
    peerCount: connectedPeers.length,
  };
}
