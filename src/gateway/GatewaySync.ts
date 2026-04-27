import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';
import { ethers } from 'ethers';
import { db } from '../db/schema';
import { decodePacket } from '../ble/PacketCodec';
import { updateTransactionStatus, getAllTransactions } from '../db/TransactionRepo';
import { loadPrivateKey } from '../crypto/KeyManager';
import { decryptFromSender } from '../crypto/Encryptor';
import { bytesToHex } from '@noble/hashes/utils';
import { useMeshStore } from '../store/meshStore';
import { RPC_URL, RPC_FALLBACKS } from '../../constants/chain';
import { DEFAULT_CHAIN_ID } from '../../constants/chain';
import type { SignedTransaction } from '../crypto/Signer';

const GATEWAY_TASK = 'MESHWALLET_GATEWAY_SYNC';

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
        console.warn('[GatewaySync] could not decrypt packet', row.packet_id);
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
        console.warn('[GatewaySync] packet missing required tx fields — skipping', row.packet_id);
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        continue;
      }

      // txId in the DB was stored as signed.txId.slice(0, 32)
      const txId = (signedTx.txId as string).slice(0, 32);
      console.log('[GatewaySync] processing packet', row.packet_id, '→ txId:', txId);
      updateTransactionStatus(txId, 'GATEWAY_RECEIVED');
      console.log('[GatewaySync] status → GATEWAY_RECEIVED — txId:', txId);

      try {
        const txHash = await broadcastTransactionDirect(
          { to: signedTx.to, amount: signedTx.amount, nonce: signedTx.nonce },
          privKeyHex,
        );
        updateTransactionStatus(txId, 'BROADCAST', txHash);
        db.runSync(`UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`, row.packet_id);
        console.log('[GatewaySync] status → BROADCAST — txId:', txId, 'txHash:', txHash);
        waitForConfirmation(txId, txHash);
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
          const provider = new ethers.JsonRpcProvider(
            url,
            DEFAULT_CHAIN_ID,
            { staticNetwork: true },
          );
          const wallet = new ethers.Wallet('0x' + privKeyHex, provider);
          const network = await provider.getNetwork();
          if (Number(network.chainId) !== DEFAULT_CHAIN_ID) {
            throw new Error(`Wrong chain from RPC ${url}: ${network.chainId}`);
          }
          const chainPendingNonce = await provider.getTransactionCount(wallet.address, 'pending');
          console.log(
            '[GatewaySync] broadcast using RPC:',
            url,
            'wallet:',
            wallet.address,
            'requested nonce:',
            signedTx.nonce,
            'chain pending nonce:',
            chainPendingNonce,
          );
          const tx = await wallet.sendTransaction({
            to: signedTx.to,
            value: BigInt(signedTx.amount),
            // Always use the network pending nonce to avoid local nonce drift.
            nonce: chainPendingNonce,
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

/**
 * Retry broadcasting a stuck transaction by its DB id.
 * Loads the stored tx, sends it directly via RPC and updates the status.
 * Throws on failure so the caller can surface the error to the user.
 */
export async function retryTransactionById(txId: string): Promise<string> {
  const tx = getAllTransactions().find((t) => t.id === txId);
  if (!tx) throw new Error('Transaction not found in database');

  const privKey = await loadPrivateKey();
  if (!privKey) throw new Error('Private key not found');
  const privKeyHex = bytesToHex(privKey);

  console.log('[GatewaySync] retrying txId:', txId, '— current status:', tx.status);
  updateTransactionStatus(txId, 'GATEWAY_RECEIVED');

  const txHash = await broadcastTransactionDirect(
    { to: tx.to_address, amount: tx.amount, nonce: tx.nonce },
    privKeyHex,
  );

  updateTransactionStatus(txId, 'BROADCAST', txHash);
  console.log('[GatewaySync] retry succeeded — txId:', txId, 'txHash:', txHash);
  waitForConfirmation(txId, txHash);

  // Clear from relay buffer so GatewaySync does not attempt it again
  db.runSync(
    `UPDATE relay_buffer SET forwarded = 1 WHERE packet_id = ?`,
    txId.slice(0, 16),
  );

  useMeshStore.getState().addEvent({
    type: 'gateway_sync',
    message: `Retry broadcast ${txId.slice(0, 8)} → ${txHash.slice(0, 12)}`,
  });

  return txHash;
}

/**
 * Poll for a transaction receipt and update status to CONFIRMED or FAILED.
 * Called fire-and-forget after every broadcast — does not throw.
 *
 * Tries each RPC in order, polls every 5 s for up to 10 minutes, then gives up
 * (leaves status as BROADCAST so the user can see it landed on-chain even if
 * we missed the receipt).
 */
export function waitForConfirmation(appTxId: string, txHash: string): void {
  const POLL_MS = 5_000;
  const MAX_ATTEMPTS = 120; // 10 minutes

  console.log('[GatewaySync] waitForConfirmation — txHash:', txHash, 'appTxId:', appTxId);

  (async () => {
    const urls = [RPC_URL, ...RPC_FALLBACKS];
    let attempts = 0;

    while (attempts < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      attempts++;

      for (const url of urls) {
        try {
          const provider = new ethers.JsonRpcProvider(
            url,
            DEFAULT_CHAIN_ID,
            { staticNetwork: true },
          );
          const receipt = await Promise.race([
            provider.getTransactionReceipt(txHash),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('receipt timeout')), 8_000),
            ),
          ]);

          if (receipt) {
            const newStatus = receipt.status === 1 ? 'CONFIRMED' : 'FAILED';
            updateTransactionStatus(appTxId, newStatus as any);
            console.log('[GatewaySync] status →', newStatus, '— txHash:', txHash, 'appTxId:', appTxId, 'block:', receipt.blockNumber);
            useMeshStore.getState().addEvent({
              type: 'gateway_sync',
              message: `${newStatus} tx ${txHash.slice(0, 12)} @ block ${receipt.blockNumber}`,
            });
            return;
          }
          // receipt is null — tx not yet mined, try next poll cycle
          break;
        } catch {
          // This RPC failed — try the next one
        }
      }
    }

    console.warn('[GatewaySync] waitForConfirmation timed out for txHash:', txHash);
  })();
}

async function getReceiptAcrossRpcs(txHash: string): Promise<ethers.TransactionReceipt | null> {
  const urls = [RPC_URL, ...RPC_FALLBACKS];

  for (const url of urls) {
    try {
      const provider = new ethers.JsonRpcProvider(
        url,
        DEFAULT_CHAIN_ID,
        { staticNetwork: true },
      );
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== DEFAULT_CHAIN_ID) continue;

      const receipt = await Promise.race([
        provider.getTransactionReceipt(txHash),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`receipt timeout: ${url}`)), 8_000),
        ),
      ]);

      if (receipt) return receipt;
    } catch {
      // Try the next RPC.
    }
  }

  return null;
}

export async function reconcileBroadcastTransactions(): Promise<{
  checked: number;
  confirmed: number;
  failed: number;
  pending: number;
}> {
  const broadcastTxs = getAllTransactions().filter(
    (t) => t.status === 'BROADCAST' && !!t.tx_hash,
  );

  let confirmed = 0;
  let failed = 0;
  let pending = 0;

  for (const tx of broadcastTxs) {
    const txHash = tx.tx_hash as string;
    const receipt = await getReceiptAcrossRpcs(txHash);

    if (!receipt) {
      pending++;
      continue;
    }

    if (receipt.status === 1) {
      updateTransactionStatus(tx.id, 'CONFIRMED');
      confirmed++;
      console.log('[GatewaySync] reconcile → CONFIRMED — txHash:', txHash, 'appTxId:', tx.id, 'block:', receipt.blockNumber);
      continue;
    }

    updateTransactionStatus(tx.id, 'FAILED');
    failed++;
    console.log('[GatewaySync] reconcile → FAILED — txHash:', txHash, 'appTxId:', tx.id, 'block:', receipt.blockNumber);
  }

  return {
    checked: broadcastTxs.length,
    confirmed,
    failed,
    pending,
  };
}
