import { create } from 'zustand';
import { MeshPacket } from '../ble/PacketCodec';

interface MeshState {
  relayBuffer: MeshPacket[];
  connectedPeers: string[];
  isScanning: boolean;
  eventLog: string[];
  addToRelayBuffer: (packet: MeshPacket) => void;
  removeFromRelayBuffer: (packetId: string) => void;
  setConnectedPeers: (peers: string[]) => void;
  setScanning: (scanning: boolean) => void;
  appendEventLog: (message: string) => void;
}

export const useMeshStore = create<MeshState>((set) => ({
  relayBuffer: [],
  connectedPeers: [],
  isScanning: false,
  eventLog: [],
  addToRelayBuffer: (packet) =>
    set((state) => ({ relayBuffer: [...state.relayBuffer, packet] })),
  removeFromRelayBuffer: (packetId) =>
    set((state) => ({
      relayBuffer: state.relayBuffer.filter((p) => p.packetId !== packetId),
    })),
  setConnectedPeers: (connectedPeers) => set({ connectedPeers }),
  setScanning: (isScanning) => set({ isScanning }),
  appendEventLog: (message) =>
    set((state) => ({
      eventLog: [`[${new Date().toLocaleTimeString()}] ${message}`, ...state.eventLog].slice(0, 100),
    })),
}));
