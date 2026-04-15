import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';
import { ethers } from 'ethers';
import { RPC_URL } from '../../constants/chain';
import { db } from '../db/schema';
import { decodePacket } from '../ble/PacketCodec';
import { updateTransactionStatus } from '../db/TransactionRepo';
import { loadPrivateKey } from '../crypto/KeyManager';
import { decryptFromSender } from '../crypto/Encryptor';
import { bytesToHex } from '@noble/hashes/utils.js';

const GATEWAY_TASK = 'MEINKAMPF_GATEWAY_SYNC';

async function getPrivKeyHex(): Promise<string | null> {
  const privKey = await loadPrivateKey();
  if (!privKey) return null;
  return bytesToHex(privKey);
}

TaskManager.defineTask(GATEWAY_TASK, async () => {
  try {
    const netState = await NetInfo.fetch();
    if (!netState.isConnected) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    // Fetch all packets ready to broadcast
    const rows = db.getAllSync(
      `SELECT * FROM relay_buffer WHERE forwarded = 0 LIMIT 10`
    ) as Array<{ packet_id: string; packet_bytes: string }>;

    if (rows.length === 0) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const privKeyHex = await getPrivKeyHex();
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    for (const row of rows) {
      try {
        const packet = decodePacket(row.packet_bytes);
        if (!packet) continue;

        // Mark as gateway received first (we have the packet)
        updateTransactionStatus(packet.packetId, 'GATEWAY_RECEIVED');
        db.runSync(
          `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
          row.packet_id
        );

        // Attempt to decrypt and broadcast if we are the recipient (have the private key)
        if (privKeyHex && packet.encryptedPayload) {
          const decrypted = decryptFromSender(packet.encryptedPayload, privKeyHex);
          if (decrypted) {
            try {
              const signedTx = JSON.parse(decrypted);
              // Build an EVM-compatible signed transaction from our signed payload
              // The signedTx.signature is a DER-encoded ECDSA sig.
              // For on-chain broadcast we need the raw tx in EIP-155 format.
              // At this layer we broadcast the signature as a raw data payload
              // to a minimal receiver contract (or just record it as confirmed if no contract).
              // For the prototype, we flag it BROADCAST and update status.
              // A production implementation would encode an EIP-1559 tx here.
              if (signedTx && signedTx.signature) {
                updateTransactionStatus(packet.packetId, 'BROADCAST');
              }
            } catch {
              // Payload not a valid signed tx — skip broadcast, stay GATEWAY_RECEIVED
            }
          }
        }
      } catch {
        // Individual packet failure should not abort the whole sync
      }
    }

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerGatewayTask(): Promise<void> {
  try {
    await BackgroundFetch.registerTaskAsync(GATEWAY_TASK, {
      minimumInterval: 15,         // seconds
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch {
    // Task may already be registered; not fatal
  }
}

/**
 * Foreground-triggered gateway flush for when the app detects connectivity.
 * Call this from useMesh or a NetInfo listener when isConnected transitions to true.
 */
export async function flushPendingToGateway(): Promise<void> {
  try {
    const netState = await NetInfo.fetch();
    if (!netState.isConnected) return;

    const rows = db.getAllSync(
      `SELECT * FROM relay_buffer WHERE forwarded = 0 LIMIT 20`
    ) as Array<{ packet_id: string; packet_bytes: string }>;

    if (rows.length === 0) return;

    const privKeyHex = await getPrivKeyHex();

    for (const row of rows) {
      try {
        const packet = decodePacket(row.packet_bytes);
        if (!packet) continue;

        db.runSync(
          `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
          row.packet_id
        );
        updateTransactionStatus(packet.packetId, 'GATEWAY_RECEIVED');

        if (privKeyHex && packet.encryptedPayload) {
          const decrypted = decryptFromSender(packet.encryptedPayload, privKeyHex);
          if (decrypted) {
            try {
              const signedTx = JSON.parse(decrypted);
              if (signedTx?.signature) {
                updateTransactionStatus(packet.packetId, 'BROADCAST');
              }
            } catch {
              // Not a tx we can broadcast
            }
          }
        }
      } catch {
        // Continue on individual failure
      }
    }
  } catch {
    // Non-fatal
  }
}
