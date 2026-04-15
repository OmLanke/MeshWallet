# MeinKampf — Expo App

Offline-first, BLE mesh P2P payment wallet. Expo SDK 54, React Native 0.81.5, TypeScript strict mode.

> For the full system design, security model, and architecture, see the [root README](../README.md).

---

## Project layout

```
meinkampf/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout — polyfills, fonts, DB init, key check
│   ├── index.tsx                 # Redirect shim
│   ├── onboarding.tsx            # First-launch key generation
│   ├── receive.tsx               # QR display + bump-receive toggle
│   ├── ledger.tsx                # Full transaction history (FlatList, pull-to-refresh)
│   └── (tabs)/
│       ├── _layout.tsx           # Tab bar config (4 tabs)
│       ├── wallet.tsx            # Main wallet: balance, recent txs, SEND/RECEIVE
│       ├── send.tsx              # Send flow: input → kinetic pairing → confirm → success
│       ├── mesh.tsx              # Network relay toggle + event log
│       └── history.tsx           # SETTINGS tab (queue status, module config, build info)
│
├── src/
│   ├── ble/                      # BLE engine
│   │   ├── BLEManager.ts         # Central scan/write + Peripheral advertising
│   │   ├── MeshRouter.ts         # Hop relay logic (dedup, TTL, SQLite buffer)
│   │   ├── PairingService.ts     # Bump-triggered nonce matching
│   │   └── PacketCodec.ts        # MeshPacket type + encode/decode/TTL helpers
│   │
│   ├── crypto/                   # Cryptography
│   │   ├── KeyManager.ts         # secp256k1 key gen, SecureStore, Ethereum address
│   │   ├── Signer.ts             # ECDSA sign/verify, UnsignedTransaction / SignedTransaction
│   │   └── Encryptor.ts          # ECIES encrypt/decrypt (ephemeral ECDH + HKDF + AES-256-GCM)
│   │
│   ├── db/                       # SQLite persistence
│   │   ├── schema.ts             # openDatabaseSync + initSchema() — 3 tables
│   │   ├── TransactionRepo.ts    # addTransaction, updateTransactionStatus, getTransactions*
│   │   └── LedgerRepo.ts         # getLedgerEntry, upsertLedgerEntry, getNextNonce
│   │
│   ├── gateway/
│   │   └── GatewaySync.ts        # registerGatewayTask() + flushPendingToGateway()
│   │
│   ├── sensors/
│   │   └── BumpDetector.ts       # Accelerometer 20Hz, 2.5g threshold, 800ms debounce
│   │
│   ├── store/
│   │   ├── walletStore.ts        # Zustand: address, publicKey, balance, pendingOutgoing
│   │   └── meshStore.ts          # Zustand: relayBuffer, connectedPeers, isScanning, eventLog
│   │
│   └── hooks/
│       ├── useWallet.ts          # walletStore + refreshBalance()
│       ├── useBump.ts            # Start/stop BumpDetector based on enabled flag
│       ├── useMesh.ts            # Orchestrates BLE permissions, scan, advertise, relay, NetInfo
│       └── useTransactionQueue.ts # queueTransaction(to, amount) + getHistory()
│
├── constants/
│   ├── ble.ts                    # UUIDs, TTL=12, BUMP_SPIKE_THRESHOLD=2.5, RELAY_BUFFER_MAX=50
│   ├── chain.ts                  # Sepolia chain ID 11155111, RPC_URL
│   └── design.ts                 # Colors, Fonts, Radius, Spacing, StatusColors, StatusLabels
│
├── polyfills.ts                  # react-native-get-random-values + global.Buffer
├── app.json                      # Expo config (newArchEnabled: false, BLE + sensors plugins)
├── tsconfig.json                 # extends expo/tsconfig.base (strict: true)
└── package.json
```

---

## Screens

| File | Tab label | What it renders |
|------|-----------|-----------------|
| `app/(tabs)/wallet.tsx` | WALLET | Balance card, recent 3 transactions, SEND/RECEIVE buttons, mesh bar chart |
| `app/(tabs)/send.tsx` | SEND | Amount input → kinetic bump pairing → confirm TX → success |
| `app/(tabs)/mesh.tsx` | NETWORK | Relay on/off toggle, topology map, event log from `meshStore` |
| `app/(tabs)/history.tsx` | SETTINGS | Queue status (relay buffer count), module toggles, build info |
| `app/ledger.tsx` | — (pushed from wallet) | Full TX list with stats, pull-to-refresh |
| `app/receive.tsx` | — (pushed from wallet) | QR code, bump-receive toggle, BLE peripheral advertising |
| `app/onboarding.tsx` | — (first launch) | Key generation, stores `onboarding_complete` in SecureStore |

**Note:** `history.tsx` renders the Settings/System Protocol screen, not a transaction list. The tab label is "SETTINGS". Full transaction history is in `ledger.tsx`.

---

## Transaction lifecycle

```
QUEUED_LOCAL → IN_MESH → GATEWAY_RECEIVED → BROADCAST → CONFIRMED
                                                       ↘ FAILED
```

Every status transition goes through `updateTransactionStatus()` in `src/db/TransactionRepo.ts`.

---

## Dev commands

All commands run from this directory (`meinkampf/`):

```bash
npm install
npx expo prebuild --clean   # after any app.json plugin change
npm run android             # npx expo run:android
npm run ios                 # npx expo run:ios
npm start                   # Metro only (no BLE)
```

---

## Key constraints

- **No Expo Go / no simulators** — BLE requires a physical Development Build device.
- **New Architecture disabled** — `"newArchEnabled": false` in `app.json`.
- **State: Zustand only** — no Redux, no Context-only globals.
- **DB: expo-sqlite v2 synchronous API** — `.execSync`, `.runSync`, `.getAllSync`, `.getFirstSync`.
- **`polyfills.ts` must be the first import** in `app/_layout.tsx` — breaks crypto otherwise.

---

## Module docs

| Module | README | AGENTS |
|--------|--------|--------|
| `app/` | [app/README.md](app/README.md) | [app/AGENTS.md](app/AGENTS.md) |
| `constants/` | [constants/README.md](constants/README.md) | [constants/AGENTS.md](constants/AGENTS.md) |
| `src/ble/` | [src/ble/README.md](src/ble/README.md) | [src/ble/AGENTS.md](src/ble/AGENTS.md) |
| `src/crypto/` | [src/crypto/README.md](src/crypto/README.md) | [src/crypto/AGENTS.md](src/crypto/AGENTS.md) |
| `src/db/` | [src/db/README.md](src/db/README.md) | [src/db/AGENTS.md](src/db/AGENTS.md) |
| `src/gateway/` | [src/gateway/README.md](src/gateway/README.md) | [src/gateway/AGENTS.md](src/gateway/AGENTS.md) |
| `src/sensors/` | [src/sensors/README.md](src/sensors/README.md) | [src/sensors/AGENTS.md](src/sensors/AGENTS.md) |
| `src/store/` | [src/store/README.md](src/store/README.md) | [src/store/AGENTS.md](src/store/AGENTS.md) |
| `src/hooks/` | [src/hooks/README.md](src/hooks/README.md) | [src/hooks/AGENTS.md](src/hooks/AGENTS.md) |
