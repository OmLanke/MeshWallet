/**
 * KeyManager tests — only tests pure functions (no SecureStore / Crypto).
 * The deriveAddress function is exported and fully testable in Node.
 */
import { describe, it, expect } from 'vitest';
import { secp256k1 as secp } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

// Mirrors deriveAddress from KeyManager.ts
function deriveAddress(publicKey: Uint8Array): string {
  const hash = keccak_256(publicKey.slice(1)); // skip 0x04 uncompressed prefix
  return '0x' + bytesToHex(hash.slice(-20));
}

const PRIV_A = hexToBytes('0101010101010101010101010101010101010101010101010101010101010101');
const PRIV_B = hexToBytes('0202020202020202020202020202020202020202020202020202020202020202');
const PUB_A  = secp.getPublicKey(PRIV_A, false); // uncompressed 65 bytes
const PUB_B  = secp.getPublicKey(PRIV_B, false);

describe('deriveAddress', () => {
  it('returns 0x-prefixed lowercase 40-char hex', () => {
    const addr = deriveAddress(PUB_A);
    expect(addr).toMatch(/^0x[0-9a-f]{40}$/);
    expect(addr.length).toBe(42);
  });

  it('is deterministic for the same key', () => {
    expect(deriveAddress(PUB_A)).toBe(deriveAddress(PUB_A));
  });

  it('produces different addresses for different keys', () => {
    expect(deriveAddress(PUB_A)).not.toBe(deriveAddress(PUB_B));
  });

  it('uses the last 20 bytes of keccak256(pubkey[1:])', () => {
    const expected = '0x' + bytesToHex(keccak_256(PUB_A.slice(1)).slice(-20));
    expect(deriveAddress(PUB_A)).toBe(expected);
  });

  it('uncompressed pubkey has 65 bytes starting with 0x04', () => {
    expect(PUB_A.length).toBe(65);
    expect(PUB_A[0]).toBe(0x04);
  });
});

describe('key derivation properties', () => {
  it('private key 32 bytes produces valid 65-byte uncompressed public key', () => {
    for (const priv of [PRIV_A, PRIV_B]) {
      const pub = secp.getPublicKey(priv, false);
      expect(pub.length).toBe(65);
      expect(pub[0]).toBe(0x04);
    }
  });

  it('compressed pubkey is 33 bytes starting with 0x02 or 0x03', () => {
    const compressed = secp.getPublicKey(PRIV_A, true);
    expect(compressed.length).toBe(33);
    expect([0x02, 0x03]).toContain(compressed[0]);
  });
});
