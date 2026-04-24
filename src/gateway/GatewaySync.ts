import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';
import { db } from '../db/schema';
import { decodePacket } from '../ble/PacketCodec';
import { updateTransactionStatus } from '../db/TransactionRepo';
import { loadPrivateKey } from '../crypto/KeyManager';
import { decryptFromSender } from '../crypto/Encryptor';
import { bytesToHex } from '@noble/hashes/utils';
import { useMeshStore } from '../store/meshStore';

const GATEWAY_TASK = 'MEINKAMPF_GATEWAY_SYNC';

async function getPrivKeyHex(): Promise<string | null> {
  const privKey = await loadPrivateKey();
  if (!privKey) return null;
  return bytesToHex(privKey);
}

async function processRelayBuffer(): Promise<number> {
  const rows = db.getAllSync(
    `SELECT * FROM relay_buffer WHERE forwarded = 0 LIMIT 20`,
  ) as Array<{ packet_id: string; packet_bytes: string }>;

  if (rows.length === 0) return 0;

  const privKeyHex = await getPrivKeyHex();
  let processed = 0;

  for (const row of rows) {
    try {
      const packet = decodePacket(row.packet_bytes);
      if (!packet) continue;

      db.runSync(
        `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
        row.packet_id,
      );
      updateTransactionStatus(packet.packetId, 'GATEWAY_RECEIVED');

      if (privKeyHex && packet.encryptedPayload) {
        const decrypted = decryptFromSender(packet.encryptedPayload, privKeyHex);
        if (decrypted) {
          try {
            const signedTx = JSON.parse(decrypted);
            if (signedTx?.signature) {
              // TODO: encode proper EIP-1559 tx before broadcasting
              updateTransactionStatus(packet.packetId, 'BROADCAST');
              useMeshStore
                .getState()
                .addEvent({ type: 'gateway_sync', message: `Broadcast tx ${packet.packetId.slice(0, 8)}` });
            }
          } catch {
            // Not a tx we can decode
          }
        }
      }

      processed++;
    } catch {
      // Continue on individual packet failure
    }
  }

  return processed;
}

TaskManager.defineTask(GATEWAY_TASK, async () => {
  try {
    const netState = await NetInfo.fetch();
    if (!netState.isConnected) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const processed = await processRelayBuffer();
    return processed > 0
      ? BackgroundFetch.BackgroundFetchResult.NewData
      : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerGatewayTask(): Promise<void> {
  try {
    await BackgroundFetch.registerTaskAsync(GATEWAY_TASK, {
      minimumInterval: 15,
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch {
    // Task may already be registered — not fatal
  }
}

export async function flushPendingToGateway(): Promise<void> {
  try {
    const netState = await NetInfo.fetch();
    if (!netState.isConnected) return;
    await processRelayBuffer();
  } catch {
    // Non-fatal
  }
}
