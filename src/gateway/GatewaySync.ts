import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';
import { ethers } from 'ethers';
import { db } from '../db/schema';
import { decodePacket } from '../ble/PacketCodec';
import { updateTransactionStatus } from '../db/TransactionRepo';
import { loadPrivateKey } from '../crypto/KeyManager';
import { decryptFromSender } from '../crypto/Encryptor';
import { bytesToHex } from '@noble/hashes/utils';
import { useMeshStore } from '../store/meshStore';
import { RPC_URL, RPC_FALLBACKS } from '../../constants/chain';
import type { SignedTransaction } from '../crypto/Signer';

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
  if (!privKeyHex) return 0;

  let processed = 0;

  for (const row of rows) {
    try {
      const packet = decodePacket(row.packet_bytes);
      if (!packet || !packet.encryptedPayload) {
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        continue;
      }

      const decrypted = decryptFromSender(packet.encryptedPayload, privKeyHex);
      if (!decrypted) {
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        continue;
      }

      let signedTx: any;
      try {
        signedTx = JSON.parse(decrypted);
      } catch {
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        continue;
      }

      if (!signedTx?.signature || !signedTx?.txId || !signedTx?.to || !signedTx?.amount) {
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        continue;
      }

      // txId in the DB was stored as signed.txId.slice(0, 32)
      const txId = (signedTx.txId as string).slice(0, 32);
      updateTransactionStatus(txId, 'GATEWAY_RECEIVED');

      try {
        const txHash = await broadcastTransactionDirect(
          { to: signedTx.to, amount: signedTx.amount, nonce: signedTx.nonce },
          privKeyHex,
        );
        updateTransactionStatus(txId, 'BROADCAST', txHash);
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        useMeshStore.getState().addEvent({
          type: 'gateway_sync',
          message: `Broadcast tx ${txId.slice(0, 8)} → ${txHash.slice(0, 12)}`,
        });
        processed++;
      } catch (broadcastErr: any) {
        // Leave forwarded = 0 so the next flush retries it
        console.warn('[GatewaySync] broadcast failed for', txId.slice(0, 8), ':', broadcastErr?.message ?? broadcastErr);
      }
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

/**
 * Broadcast a signed transaction directly to the RPC endpoint (Sepolia).
 * Uses ethers.Wallet to build and send a proper EIP-1559 transaction.
 * Tries primary RPC then each fallback on failure.
 *
 * @returns The on-chain transaction hash.
 */
export async function broadcastTransactionDirect(
  signedTx: Pick<SignedTransaction, 'to' | 'amount' | 'nonce'>,
  privKeyHex: string,
): Promise<string> {
  const urls = [RPC_URL, ...RPC_FALLBACKS];
  let lastError: unknown;

  for (const url of urls) {
    try {
      const result = await Promise.race([
        (async () => {
          const provider = new ethers.JsonRpcProvider(url);
          const wallet = new ethers.Wallet('0x' + privKeyHex, provider);
          const tx = await wallet.sendTransaction({
            to: signedTx.to,
            value: BigInt(signedTx.amount),
            nonce: signedTx.nonce,
          });
          return tx.hash;
        })(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`RPC timeout: ${url}`)), 15_000),
        ),
      ]);
      return result;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError ?? new Error('All RPC endpoints unreachable');
}
