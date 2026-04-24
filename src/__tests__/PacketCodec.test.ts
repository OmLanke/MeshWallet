import { describe, it, expect } from 'vitest';
import { encodePacket, decodePacket, decrementTTL, isPacketExpired } from '../ble/PacketCodec';
import type { MeshPacket } from '../ble/PacketCodec';

const SAMPLE_PACKET: MeshPacket = {
  packetId: 'test-packet-01',
  ttl: 12,
  senderPubKey: '04' + 'ab'.repeat(32),
  recipientPubKey: '04' + 'cd'.repeat(32),
  encryptedPayload: 'deadbeef'.repeat(16),
  relayChain: ['peer1', 'peer2'],
  createdAt: 1700000000000,
};

describe('PacketCodec', () => {
  it('encodes and decodes round-trip', () => {
    const encoded = encodePacket(SAMPLE_PACKET);
    expect(typeof encoded).toBe('string');
    const decoded = decodePacket(encoded);
    expect(decoded).toMatchObject(SAMPLE_PACKET);
  });

  it('returns null for invalid JSON', () => {
    expect(decodePacket('not-json')).toBeNull();
  });

  it('returns null for missing packetId', () => {
    const broken = JSON.stringify({ ttl: 5 });
    expect(decodePacket(broken)).toBeNull();
  });

  it('returns null for missing ttl', () => {
    const broken = JSON.stringify({ packetId: 'abc' });
    expect(decodePacket(broken)).toBeNull();
  });

  it('handles empty relay chain', () => {
    const p: MeshPacket = { ...SAMPLE_PACKET, relayChain: [] };
    expect(decodePacket(encodePacket(p))!.relayChain).toEqual([]);
  });

  it('handles large relay chain', () => {
    const p: MeshPacket = { ...SAMPLE_PACKET, relayChain: Array.from({ length: 8 }, (_, i) => `peer${i}`) };
    const decoded = decodePacket(encodePacket(p));
    expect(decoded!.relayChain).toEqual(p.relayChain);
  });

  it('preserves TTL exactly', () => {
    for (const ttl of [0, 1, 7, 12, 15]) {
      const p = { ...SAMPLE_PACKET, ttl };
      expect(decodePacket(encodePacket(p))!.ttl).toBe(ttl);
    }
  });

  it('preserves timestamp', () => {
    const decoded = decodePacket(encodePacket(SAMPLE_PACKET));
    expect(decoded!.createdAt).toBe(SAMPLE_PACKET.createdAt);
  });

  describe('decrementTTL', () => {
    it('reduces TTL by 1', () => {
      const decremented = decrementTTL(SAMPLE_PACKET, 'myPrefix');
      expect(decremented.ttl).toBe(SAMPLE_PACKET.ttl - 1);
    });

    it('appends to relay chain', () => {
      const decremented = decrementTTL(SAMPLE_PACKET, 'myPrefix');
      expect(decremented.relayChain).toContain('myPrefix');
      expect(decremented.relayChain.length).toBe(SAMPLE_PACKET.relayChain.length + 1);
    });

    it('does not mutate original', () => {
      decrementTTL(SAMPLE_PACKET, 'x');
      expect(SAMPLE_PACKET.ttl).toBe(12);
      expect(SAMPLE_PACKET.relayChain.length).toBe(2);
    });
  });

  describe('isPacketExpired', () => {
    it('returns true when ttl is 0', () => {
      expect(isPacketExpired({ ...SAMPLE_PACKET, ttl: 0 })).toBe(true);
    });

    it('returns true when ttl is negative', () => {
      expect(isPacketExpired({ ...SAMPLE_PACKET, ttl: -1 })).toBe(true);
    });

    it('returns false when ttl is positive', () => {
      expect(isPacketExpired({ ...SAMPLE_PACKET, ttl: 1 })).toBe(false);
    });
  });
});
