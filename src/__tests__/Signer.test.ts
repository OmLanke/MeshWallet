/**
 * Signer tests — self-contained, no Expo/RN dependencies.
 * Tests the core crypto logic of serialization, signing and verification
 * by directly using @noble/secp256k1 the same way Signer.ts does.
 * NOTE: secp256k1 v3 signAsync returns a Signature object; use .toCompactHex()
 */
import { describe, it, expect } from 'vitest';
import { secp256k1 as secp } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';

// Mirrors Signer.ts internals without importing Expo modules
interface UnsignedTx {
  from: string; to: string; amount: string;
  nonce: number; chainId: number; timestamp: number;
}
function serializeTx(tx: UnsignedTx) {
  return utf8ToBytes(`${tx.from}:${tx.to}:${tx.amount}:${tx.nonce}:${tx.chainId}:${tx.timestamp}`);
}
function signTx(tx: UnsignedTx, privKey: Uint8Array) {
  const msgHash = keccak_256(serializeTx(tx));
  // @noble/curves/secp256k1: sign returns Signature object
  const sig = secp.sign(msgHash, privKey);
  return { signature: sig.toCompactHex(), txId: bytesToHex(msgHash) };
}
function verifyTx(tx: UnsignedTx, signature: string, pubKeyHex: string): boolean {
  try {
    const msgHash = keccak_256(serializeTx(tx));
    return secp.verify(signature, msgHash, pubKeyHex);
  } catch { return false; }
}
function deriveAddr(pubKey: Uint8Array) {
  const hash = keccak_256(pubKey.slice(1));
  return '0x' + bytesToHex(hash.slice(-20));
}

const PRIV = hexToBytes('0101010101010101010101010101010101010101010101010101010101010101');
const PUB  = secp.getPublicKey(PRIV, false);

describe('Ethereum address derivation', () => {
  it('produces 42-char 0x-prefixed address', () => {
    expect(deriveAddr(PUB)).toMatch(/^0x[0-9a-f]{40}$/);
  });

  it('is deterministic', () => {
    expect(deriveAddr(PUB)).toBe(deriveAddr(PUB));
  });

  it('differs for different keys', () => {
    const priv2 = hexToBytes('0202020202020202020202020202020202020202020202020202020202020202');
    expect(deriveAddr(PUB)).not.toBe(deriveAddr(secp.getPublicKey(priv2, false)));
  });
});

describe('Transaction signing & verification', () => {
  const TX: UnsignedTx = {
    from: '0xaaaa', to: '0xbbbb',
    amount: '1000000000000000000', nonce: 0,
    chainId: 11155111, timestamp: 1700000000000,
  };

  it('signs and verifies successfully', async () => {
    const { signature } = await signTx(TX, PRIV);
    expect(verifyTx(TX, signature, bytesToHex(PUB))).toBe(true);
  });

  it('rejects tampered amount', async () => {
    const { signature } = await signTx(TX, PRIV);
    const tampered = { ...TX, amount: '9999999999999999999' };
    expect(verifyTx(tampered, signature, bytesToHex(PUB))).toBe(false);
  });

  it('rejects tampered recipient', async () => {
    const { signature } = await signTx(TX, PRIV);
    const tampered = { ...TX, to: '0xevil' };
    expect(verifyTx(tampered, signature, bytesToHex(PUB))).toBe(false);
  });

  it('rejects tampered nonce', async () => {
    const { signature } = await signTx(TX, PRIV);
    expect(verifyTx({ ...TX, nonce: 99 }, signature, bytesToHex(PUB))).toBe(false);
  });

  it('rejects wrong public key', async () => {
    const { signature } = await signTx(TX, PRIV);
    const wrongPub = secp.getPublicKey(hexToBytes('0202020202020202020202020202020202020202020202020202020202020202'), false);
    expect(verifyTx(TX, signature, bytesToHex(wrongPub))).toBe(false);
  });

  it('txId is deterministic for same inputs', async () => {
    const r1 = await signTx(TX, PRIV);
    const r2 = await signTx(TX, PRIV);
    expect(r1.txId).toBe(r2.txId);
  });

  it('txId differs for different transactions', async () => {
    const r1 = await signTx(TX, PRIV);
    const r2 = await signTx({ ...TX, nonce: 1 }, PRIV);
    expect(r1.txId).not.toBe(r2.txId);
  });

  it('different keys produce different signatures', async () => {
    const priv2 = hexToBytes('0202020202020202020202020202020202020202020202020202020202020202');
    const r1 = await signTx(TX, PRIV);
    const r2 = await signTx(TX, priv2);
    expect(r1.signature).not.toBe(r2.signature);
  });
});
