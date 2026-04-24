import { gcm } from '@noble/ciphers/aes';
import { randomBytes } from '@noble/ciphers/webcrypto';
import { hexToBytes, bytesToHex } from '@noble/hashes/utils';
import { keccak_256 } from '@noble/hashes/sha3';
import { utf8ToBytes } from '@noble/hashes/utils';

/**
 * Derive a 32-byte symmetric key from a private key hex.
 * Uses keccak256 of the private key as the AES key.
 */
function deriveAesKey(privKeyHex: string): Uint8Array {
  return keccak_256(hexToBytes(privKeyHex));
}

/**
 * Encrypt payload with AES-256-GCM using a key derived from the sender's private key.
 * Returns hex string: nonce(24) + ciphertext + tag
 */
export function encryptForSender(payload: string, senderPrivKeyHex: string): string {
  const key = deriveAesKey(senderPrivKeyHex);
  const nonce = randomBytes(24);
  const data = utf8ToBytes(payload);
  const aes = gcm(key, nonce);
  const encrypted = aes.encrypt(data);
  // Combine nonce + encrypted (which includes 16-byte tag at end)
  const result = new Uint8Array(nonce.length + encrypted.length);
  result.set(nonce, 0);
  result.set(encrypted, nonce.length);
  return bytesToHex(result);
}

/**
 * Decrypt AES-256-GCM payload encrypted by encryptForSender.
 */
export function decryptFromSender(encryptedHex: string, senderPrivKeyHex: string): string | null {
  try {
    const key = deriveAesKey(senderPrivKeyHex);
    const bytes = hexToBytes(encryptedHex);
    const nonce = bytes.slice(0, 24);
    const ciphertext = bytes.slice(24);
    const aes = gcm(key, nonce);
    const decrypted = aes.decrypt(ciphertext);
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}
