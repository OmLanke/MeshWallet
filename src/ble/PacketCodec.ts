import { bytesToHex } from '@noble/hashes/utils';

export type PacketStatus =
  | 'QUEUED_LOCAL'
  | 'IN_MESH'
  | 'GATEWAY_RECEIVED'
  | 'BROADCAST'
  | 'CONFIRMED'
  | 'FAILED';

export interface MeshPacket {
  packetId: string;
  ttl: number;
  senderPubKey: string;
  recipientPubKey: string;
  encryptedPayload: string;
  relayChain: string[];
  createdAt: number;
}

export function encodePacket(packet: MeshPacket): string {
  return JSON.stringify(packet);
}

export function decodePacket(raw: string): MeshPacket | null {
  try {
    const p = JSON.parse(raw) as MeshPacket;
    if (!p.packetId || typeof p.ttl !== 'number') return null;
    return p;
  } catch {
    return null;
  }
}

export function decrementTTL(packet: MeshPacket, myPubKeyPrefix: string): MeshPacket {
  return {
    ...packet,
    ttl: packet.ttl - 1,
    relayChain: [...packet.relayChain, myPubKeyPrefix],
  };
}

export function isPacketExpired(packet: MeshPacket): boolean {
  return packet.ttl <= 0;
}
