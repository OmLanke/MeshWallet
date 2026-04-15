# src/crypto/ — Cryptographic Primitives

Three files implementing key management, transaction signing, and payload encryption. All use `@noble/*` libraries — deterministic, auditable, no server involvement.

## Files

### `KeyManager.ts`

Manages the secp256k1 keypair for the wallet identity.

Storage key: `'meinkampf_privkey'` in `expo-secure-store`.

#### Exports

**`generateAndStoreKeyPair(): Promise<{ address: string; publicKey: string }>`**
1. Generates 32 random bytes via `expo-crypto`'s `getRandomBytesAsync`
2. Derives uncompressed public key via `secp.getPublicKey(privateKey, false)`
3. Stores private key as hex in SecureStore
4. Returns `{ address, publicKey: bytesToHex(publicKey) }` — public key is hex-encoded

**`loadPrivateKey(): Promise<Uint8Array | null>`**
- Reads hex from SecureStore, converts to `Uint8Array`. Returns `null` if not found.

**`getPublicKey(): Promise<Uint8Array | null>`**
- Loads private key then derives uncompressed public key. Returns `null` if no key.

**`deriveAddress(publicKey: Uint8Array): string`**
- Ethereum-style: `keccak256(publicKey.slice(1))` (drops the `0x04` uncompressed prefix), takes the last 20 bytes.
- Returns `'0x' + hex`.

**`hasKeys(): Promise<boolean>`**
- Returns `true` if a private key exists in SecureStore.

---

### `Signer.ts`

ECDSA transaction signing and verification.

#### Types

**`UnsignedTransaction`**
```ts
{
  from: string;      // Ethereum address
  to: string;        // Ethereum address
  amount: string;    // BTC amount as string (avoids float precision loss)
  nonce: number;
  chainId: number;
  timestamp: number; // Unix ms
}
```

**`SignedTransaction extends UnsignedTransaction`**
```ts
{
  signature: string; // DER-encoded hex of ECDSA signature
  txId: string;      // keccak256 hex of the serialized message (the signing hash)
}
```

#### Exports

**`signTransaction(tx: UnsignedTransaction): Promise<SignedTransaction>`**
1. Loads private key from KeyManager
2. Serializes: `` `${from}:${to}:${amount}:${nonce}:${chainId}:${timestamp}` `` as UTF-8 bytes
3. Hashes with `keccak_256`
4. Signs with `secp.signAsync(msgHash, privKey)`
5. Returns `{ ...tx, signature: sig.toDERHex(), txId: bytesToHex(msgHash) }`

**`verifyTransaction(tx: SignedTransaction, publicKeyHex: string): boolean`**
- Re-serializes and re-hashes, then calls `secp.verify(sig, msgHash, pubKey)`.
- Returns `false` on any error.

---

### `Encryptor.ts`

ECIES (Elliptic Curve Integrated Encryption Scheme) for packet payloads.

#### Wire format

`ephemeralPubKeyHex:ivHex:ciphertextHex` — three colon-delimited hex segments.

#### Exports

**`encryptToRecipient(plaintext: string, recipientPubKeyHex: string): string`**

1. Generate ephemeral keypair (`randomBytes(32)` for private, `secp.getPublicKey` for public — uncompressed)
2. ECDH: `secp.getSharedSecret(ephemeralPrivKey, recipientPubKey)` → `sharedPoint.slice(1, 33)` (X coordinate)
3. HKDF: `hkdf(sha256, sharedSecret, undefined, undefined, 32)` → 32-byte AES key
4. AES-256-GCM encrypt with 12-byte random IV
5. Return `bytesToHex(ephemeralPubKey) + ':' + bytesToHex(iv) + ':' + bytesToHex(ciphertext)`

**`decryptFromSender(encryptedHex: string, recipientPrivKeyHex: string): string | null`**

1. Split on `:` — expects exactly 3 parts
2. Re-derive shared secret: `secp.getSharedSecret(recipientPrivKey, ephemeralPubKey)` → X coordinate
3. HKDF → AES key
4. AES-256-GCM decrypt
5. Return `TextDecoder().decode(plaintext)` or `null` on any error
