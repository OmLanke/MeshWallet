import * as secp from '@noble/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { loadPrivateKey } from './KeyManager';

export interface UnsignedTransaction {
  from: string;
  to: string;
  amount: string;    // as string to avoid float issues (represent in smallest unit)
  nonce: number;
  chainId: number;
  timestamp: number;
}

export interface SignedTransaction extends UnsignedTransaction {
  signature: string;
  txId: string;
}

function serializeTx(tx: UnsignedTransaction): Uint8Array {
  const str = `${tx.from}:${tx.to}:${tx.amount}:${tx.nonce}:${tx.chainId}:${tx.timestamp}`;
  return utf8ToBytes(str);
}

export async function signTransaction(tx: UnsignedTransaction): Promise<SignedTransaction> {
  const privKey = await loadPrivateKey();
  if (!privKey) throw new Error('No private key found');

  const serialized = serializeTx(tx);
  const msgHash = keccak_256(serialized);

  const sigBytes = await secp.signAsync(msgHash, privKey);
  const signature = bytesToHex(sigBytes as Uint8Array);
  const txId = bytesToHex(msgHash);

  return { ...tx, signature, txId };
}

export function verifyTransaction(tx: SignedTransaction, publicKeyHex: string): boolean {
  try {
    const serialized = serializeTx(tx);
    const msgHash = keccak_256(serialized);
    const sigBytes = hexToBytes(tx.signature);
    const pubKey = hexToBytes(publicKeyHex);
    return secp.verify(sigBytes, msgHash, pubKey) as boolean;
  } catch {
    return false;
  }
}
