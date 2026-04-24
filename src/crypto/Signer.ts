import { secp256k1 as secp } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import { loadPrivateKey } from './KeyManager';

export interface UnsignedTransaction {
  from: string;
  to: string;
  amount: string; // wei as string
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

  // @noble/curves/secp256k1: sign returns Signature object with .toCompactHex()
  const sig = secp.sign(msgHash, privKey);
  const signature = sig.toCompactHex();
  const txId = bytesToHex(msgHash);

  return { ...tx, signature, txId };
}

export function verifyTransaction(tx: SignedTransaction, publicKeyHex: string): boolean {
  try {
    const serialized = serializeTx(tx);
    const msgHash = keccak_256(serialized);
    // @noble/curves accepts compact hex string directly
    return secp.verify(tx.signature, msgHash, publicKeyHex);
  } catch {
    return false;
  }
}
