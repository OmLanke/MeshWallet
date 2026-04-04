import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as secp from '@noble/secp256k1';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { keccak_256 } from '@noble/hashes/sha3.js';

const PRIVKEY_STORAGE_KEY = 'meinkampf_privkey';

export async function generateAndStoreKeyPair(): Promise<{ address: string; publicKey: string }> {
  const randomBytes = await Crypto.getRandomBytesAsync(32);
  const privateKey = new Uint8Array(randomBytes);
  const publicKey = secp.getPublicKey(privateKey, false); // uncompressed

  await SecureStore.setItemAsync(PRIVKEY_STORAGE_KEY, bytesToHex(privateKey));

  const address = deriveAddress(publicKey);
  return { address, publicKey: bytesToHex(publicKey) };
}

export async function loadPrivateKey(): Promise<Uint8Array | null> {
  const hex = await SecureStore.getItemAsync(PRIVKEY_STORAGE_KEY);
  if (!hex) return null;
  return hexToBytes(hex);
}

export async function getPublicKey(): Promise<Uint8Array | null> {
  const privKey = await loadPrivateKey();
  if (!privKey) return null;
  return secp.getPublicKey(privKey, false);
}

export function deriveAddress(publicKey: Uint8Array): string {
  // Ethereum-style: keccak256 of pubkey (minus prefix byte), take last 20 bytes
  const hash = keccak_256(publicKey.slice(1)); // skip 0x04 prefix
  return '0x' + bytesToHex(hash.slice(-20));
}

export async function hasKeys(): Promise<boolean> {
  const key = await SecureStore.getItemAsync(PRIVKEY_STORAGE_KEY);
  return !!key;
}
