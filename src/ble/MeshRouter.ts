import { db } from '../db/schema';
import { decodePacket, decrementTTL, encodePacket, isPacketExpired, MeshPacket } from './PacketCodec';
import { writePacketToDevice } from './BLEManager';
import { RELAY_BUFFER_MAX } from '../../constants/ble';

/**
 * Store an incoming packet in the relay buffer and forward it to known peers.
 */
export async function relayPacket(
  packet: MeshPacket,
  myPubKeyPrefix: string,
  knownPeerDeviceIds: string[]
): Promise<void> {
  if (isPacketExpired(packet)) return;

  // Avoid relay loops — skip if we already relayed this packet
  const existing = db.getFirstSync(
    `SELECT packet_id FROM relay_buffer WHERE packet_id = ?`,
    packet.packetId
  );
  if (existing) return;

  // Enforce relay buffer capacity
  const count = (db.getFirstSync(`SELECT COUNT(*) as cnt FROM relay_buffer`) as { cnt: number })?.cnt ?? 0;
  if (count >= RELAY_BUFFER_MAX) return;

  const updated = decrementTTL(packet, myPubKeyPrefix);
  if (isPacketExpired(updated)) return;

  // Store in relay buffer
  db.runSync(
    `INSERT OR IGNORE INTO relay_buffer (packet_id, packet_bytes, received_at, ttl, forwarded) VALUES (?, ?, ?, ?, 0)`,
    updated.packetId,
    encodePacket(updated),
    Date.now(),
    updated.ttl
  );

  // Forward to all visible peers
  for (const peerId of knownPeerDeviceIds) {
    await writePacketToDevice(peerId, updated);
  }
}

/**
 * Load all unforwarded packets from relay buffer.
 */
export function getPendingRelayPackets(): MeshPacket[] {
  const rows = db.getAllSync(
    `SELECT packet_bytes FROM relay_buffer WHERE forwarded = 0`
  ) as Array<{ packet_bytes: string }>;

  return rows
    .map(r => decodePacket(r.packet_bytes))
    .filter((p): p is MeshPacket => p !== null);
}

/**
 * Mark a packet as forwarded to the gateway.
 */
export function markPacketForwarded(packetId: string): void {
  db.runSync(
    `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
    packetId
  );
}
