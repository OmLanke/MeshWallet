import { gcm } from '@noble/ciphers/aes.js';
import * as secp from '@noble/secp256k1';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes, randomBytes } from '@noble/hashes/utils.js';

/**
 * ECIES-style encryption:
 * 1. Generate ephemeral key pair
 * 2. ECDH shared secret with recipient public key
 * 3. Derive AES key from shared secret via HKDF
 * 4. AES-256-GCM encrypt the plaintext
 * Returns: ephemeralPubKey (hex) + nonce (hex) + ciphertext (hex)
 */
export function encryptToRecipient(
  plaintext: string,
  recipientPubKeyHex: string
): string {
  const recipientPubKey = hexToBytes(recipientPubKeyHex);
  const ephemeralPrivKey = randomBytes(32);
  const ephemeralPubKey = secp.getPublicKey(ephemeralPrivKey, false);

  // ECDH: shared point
  const sharedPoint = secp.getSharedSecret(ephemeralPrivKey, recipientPubKey);
  const sharedSecret = sharedPoint.slice(1, 33); // take X coordinate

  // Derive AES key via HKDF
  const aesKey = hkdf(sha256, sharedSecret, undefined, undefined, 32);

  const iv = randomBytes(12); // 96-bit nonce for GCM
  const cipher = gcm(aesKey, iv);
  const plaintextBytes = utf8ToBytes(plaintext);
  const ciphertext = cipher.encrypt(plaintextBytes);

  // Encode as: ephemeralPubKey || iv || ciphertext (all hex)
  return bytesToHex(ephemeralPubKey) + ':' + bytesToHex(iv) + ':' + bytesToHex(ciphertext);
}

/**
 * Decrypt an ECIES-encrypted payload using the recipient private key.
 */
export function decryptFromSender(
  encryptedHex: string,
  recipientPrivKeyHex: string
): string | null {
  try {
    const parts = encryptedHex.split(':');
    if (parts.length !== 3) return null;
    const [ephemeralPubKeyHex, ivHex, ciphertextHex] = parts;

    const ephemeralPubKey = hexToBytes(ephemeralPubKeyHex);
    const recipientPrivKey = hexToBytes(recipientPrivKeyHex);
    const iv = hexToBytes(ivHex);
    const ciphertext = hexToBytes(ciphertextHex);

    const sharedPoint = secp.getSharedSecret(recipientPrivKey, ephemeralPubKey);
    const sharedSecret = sharedPoint.slice(1, 33);

    const aesKey = hkdf(sha256, sharedSecret, undefined, undefined, 32);

    const cipher = gcm(aesKey, iv);
    const plaintext = cipher.decrypt(ciphertext);
    return new TextDecoder().decode(plaintext);
  } catch {
    return null;
  }
}
