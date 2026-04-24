import { create, StateCreator } from 'zustand';
import { MeshPacket } from '../ble/PacketCodec';

export interface MeshEvent {
  id: string;
  type: 'received' | 'forwarded' | 'gateway_sync' | 'ack';
  message: string;
  timestamp: number;
}

interface MeshState {
  relayBuffer: MeshPacket[];
  connectedPeers: string[];
  isScanning: boolean;
  relayEnabled: boolean;
  events: MeshEvent[];
  addToRelayBuffer: (packet: MeshPacket) => void;
  removeFromRelayBuffer: (packetId: string) => void;
  setConnectedPeers: (peers: string[]) => void;
  setScanning: (scanning: boolean) => void;
  setRelayEnabled: (enabled: boolean) => void;
  addEvent: (event: Omit<MeshEvent, 'id' | 'timestamp'>) => void;
  clearEvents: () => void;
}

let eventCounter = 0;

const meshSlice: StateCreator<MeshState> = (set) => ({
  relayBuffer: [],
  connectedPeers: [],
  isScanning: false,
  relayEnabled: true,
  events: [],
  addToRelayBuffer: (packet: MeshPacket) =>
    set((state: MeshState) => ({
      relayBuffer: [...state.relayBuffer.slice(-49), packet],
    })),
  removeFromRelayBuffer: (packetId: string) =>
    set((state: MeshState) => ({
      relayBuffer: state.relayBuffer.filter((p: MeshPacket) => p.packetId !== packetId),
    })),
  setConnectedPeers: (connectedPeers: string[]) => set({ connectedPeers }),
  setScanning: (isScanning: boolean) => set({ isScanning }),
  setRelayEnabled: (relayEnabled: boolean) => set({ relayEnabled }),
  addEvent: (event: Omit<MeshEvent, 'id' | 'timestamp'>) =>
    set((state: MeshState) => ({
      events: [
        { ...event, id: String(++eventCounter), timestamp: Date.now() },
        ...state.events.slice(0, 49),
      ],
    })),
  clearEvents: () => set({ events: [] }),
});

export const useMeshStore = create<MeshState>(meshSlice);
