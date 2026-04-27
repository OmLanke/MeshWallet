import { describe, it, expect } from 'vitest';
import { encryptForSender, decryptFromSender } from '../crypto/Encryptor';
import { bytesToHex } from '@noble/hashes/utils';
import { randomBytes } from '@noble/ciphers/webcrypto';

describe('Encryptor', () => {
  const mockPrivKey = bytesToHex(new Uint8Array(32).fill(0xab));

  it('encrypts and decrypts round-trip', () => {
    const plaintext = 'Hello, MeshWallet!';
    const encrypted = encryptForSender(plaintext, mockPrivKey);
    const decrypted = decryptFromSender(encrypted, mockPrivKey);
    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext each call (random nonce)', () => {
    const plaintext = 'same-message';
    const e1 = encryptForSender(plaintext, mockPrivKey);
    const e2 = encryptForSender(plaintext, mockPrivKey);
    expect(e1).not.toBe(e2);
  });

  it('returns null with wrong key', () => {
    const plaintext = 'secret';
    const encrypted = encryptForSender(plaintext, mockPrivKey);
    const wrongKey = bytesToHex(new Uint8Array(32).fill(0xcd));
    const decrypted = decryptFromSender(encrypted, wrongKey);
    expect(decrypted).toBeNull();
  });

  it('returns null for tampered ciphertext', () => {
    const plaintext = 'secret';
    const encrypted = encryptForSender(plaintext, mockPrivKey);
    // Flip last byte in hex
    const tampered = encrypted.slice(0, -2) + 'ff';
    const decrypted = decryptFromSender(tampered, mockPrivKey);
    // AES-GCM authentication tag check should fail
    expect(decrypted).toBeNull();
  });

  it('handles empty string payload', () => {
    const encrypted = encryptForSender('', mockPrivKey);
    const decrypted = decryptFromSender(encrypted, mockPrivKey);
    expect(decrypted).toBe('');
  });

  it('handles JSON payload', () => {
    const data = JSON.stringify({ from: '0xabc', to: '0xdef', amount: '1000000000000000000', nonce: 0 });
    const encrypted = encryptForSender(data, mockPrivKey);
    const decrypted = decryptFromSender(encrypted, mockPrivKey);
    expect(decrypted).toBe(data);
    expect(JSON.parse(decrypted!)).toMatchObject({ from: '0xabc' });
  });

  it('handles unicode payload', () => {
    const data = '🔐 transfer 💰';
    const encrypted = encryptForSender(data, mockPrivKey);
    const decrypted = decryptFromSender(encrypted, mockPrivKey);
    expect(decrypted).toBe(data);
  });
});
