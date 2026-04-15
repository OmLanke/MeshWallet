# AGENTS.md — src/crypto/

## Polyfills must be loaded before any crypto call

`global.Buffer` and `react-native-get-random-values` (set in `polyfills.ts`) are required by `@noble/secp256k1` and `@noble/ciphers`. If you see `ReferenceError: Buffer is not defined` or `crypto.getRandomValues is not a function`, the polyfill import is missing or mis-ordered in `_layout.tsx`.

## `amount` is stored as a string, not a number

`UnsignedTransaction.amount` is typed `string` deliberately to prevent floating-point precision loss. The serialization in `signTransaction` colon-joins it as-is. Never coerce it to `number` before signing — it would change the hash.

## `txId` is the signing hash, not a blockchain tx hash

`SignedTransaction.txId` = `bytesToHex(keccak256(serializedTx))`. This is the internal identifier used to track the transaction through the local DB and relay pipeline. `StoredTransaction.txHash` (nullable) is for the eventual on-chain transaction hash once broadcast.

## Public key format consistency

- `KeyManager.generateAndStoreKeyPair()` returns `publicKey` as a hex string (from `bytesToHex`)
- `KeyManager.getPublicKey()` returns `Uint8Array`
- `walletStore` holds `publicKey` as hex string
- `Encryptor` accepts/returns hex strings
- `PairingService` slices the hex string for nonce computation

Always check which format a function expects. The distinction between `Uint8Array` and `hex string` is the source of most type mismatches in this module.

## `deriveAddress` skips the 0x04 prefix

`publicKey.slice(1)` drops the first byte (the `0x04` uncompressed point prefix) before hashing. This matches Ethereum's `keccak256(pubkey[1:])` convention. Passing a compressed public key here will produce a wrong address silently.

## ECDH uses the uncompressed form but we only take the X coordinate

`secp.getSharedSecret(privKey, pubKey)` with an uncompressed pubkey returns 65 bytes. We take `sharedPoint.slice(1, 33)` — the X coordinate (bytes 1–32). The Y coordinate and prefix byte are discarded. This is standard ECIES practice.

## `verifyTransaction` accepts a hex public key, not a Uint8Array

The signature: `verifyTransaction(tx, publicKeyHex: string)`. Internally it calls `hexToBytes(publicKeyHex)`. Pass the hex-encoded public key from `walletStore.publicKey`.
