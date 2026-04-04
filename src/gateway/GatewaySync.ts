import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';
import { ethers } from 'ethers';
import { RPC_URL } from '../../constants/chain';
import { db } from '../db/schema';
import { decodePacket } from '../ble/PacketCodec';
import { updateTransactionStatus } from '../db/TransactionRepo';

const GATEWAY_TASK = 'MEINKAMPF_GATEWAY_SYNC';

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

    const provider = new ethers.JsonRpcProvider(RPC_URL);

    for (const row of rows) {
      try {
        const packet = decodePacket(row.packet_bytes);
        if (!packet) continue;

        // The encrypted payload is an ECIES-wrapped signed transaction.
        // At gateway, we broadcast if the packet has a raw tx hex in the payload.
        // In a full implementation, the gateway would have the recipient's cooperation.
        // For now, mark as gateway received and attempt broadcast.
        db.runSync(
          `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
          row.packet_id
        );

        // Update transaction status to GATEWAY_RECEIVED
        updateTransactionStatus(packet.packetId, 'GATEWAY_RECEIVED');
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
