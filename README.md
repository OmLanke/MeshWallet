# MeinKampf 💸

> **Offline-first, air-gapped peer-to-peer mobile wallet — pay anyone, anywhere, even when the internet doesn't exist.**

---

## Table of Contents

1. [What Is MeinKampf?](#what-is-meinkampf)
2. [Why Does This Exist?](#why-does-this-exist)
3. [Core Features](#core-features)
4. [How It Works — End-to-End Flow](#how-it-works--end-to-end-flow)
5. [System Architecture](#system-architecture)
6. [Tech Stack](#tech-stack)
7. [Key Concepts & Terminology](#key-concepts--terminology)
8. [Security Model](#security-model)
9. [Transaction Lifecycle](#transaction-lifecycle)
10. [Known Constraints & Design Decisions](#known-constraints--design-decisions)
11. [Project Structure](#project-structure)
12. [Getting Started (Dev)](#getting-started-dev)
13. [Roadmap](#roadmap)

---

## What Is MeinKampf?

MeinKampf is a decentralized, offline-first mobile payment wallet built with React Native (Expo). It enables cryptographically signed peer-to-peer financial transactions **entirely without internet connectivity or cellular service**.

The interaction model is built around a single physical gesture: **two users bump their phones together**. The impact is detected via the device accelerometer, which triggers a secure Bluetooth Low Energy (BLE) handshake. The signed transaction is then relayed hop-by-hop through a passive mesh network of nearby MeinKampf users until it reaches a device with internet access, at which point it is automatically broadcast to the blockchain.

Think: **Bump. Sign. Gone.** The payment routes itself.

---

## Why Does This Exist?

Traditional payment rails — UPI, card networks, bank transfers — all require a live internet connection at the point of transaction. This excludes hundreds of millions of people: rural populations in connectivity dead zones, festival-goers at network-saturated venues, disaster survivors in infrastructure-down scenarios, and anyone in an underground metro or basement.

MeinKampf inverts the assumption. Instead of requiring the payer or payee to have a connection, it treats the *crowd itself* as the network — converting every phone running the app into a silent relay node that carries encrypted transaction packets until the internet reappears.

---

## Core Features

### 1. Functional Offline Payment Interface
A consumer-ready wallet screen where users can:
- View their local balance (derived from confirmed on-chain state + queued outgoing transactions)
- Input a payment amount and recipient
- Sign the transaction fully offline using their locally-stored private key
- See a real-time status feed of all pending and confirmed transactions

No network connection is required at any step of payment creation or signing.

### 2. Kinetic Device-Pairing (Bump-to-Pay)
The `expo-sensors` Accelerometer API continuously monitors the IMU. When a sudden deceleration spike exceeding a configurable threshold (default: ~2.5g) is detected, the app treats this as a pairing intent event and:
1. Broadcasts a BLE advertisement tagged with a short-lived pairing nonce derived from the current timestamp + device public key hash
2. Simultaneously scans for other devices broadcasting the same class of advertisement within a tight time window (~800ms)
3. Cross-matches nonces between devices to identify the collision partner
4. Promotes this discovered device to a trusted one-time payment peer

This isolates the intended recipient from all other nearby BLE devices — solving the ambient crowded-environment problem without NFC hardware.

### 3. Decentralized BLE Mesh Relay
Every device running MeinKampf operates in dual BLE mode (Central + Peripheral simultaneously) using `react-native-ble-plx`. Signed transaction packets include:
- **TTL (Time-to-Live):** hop counter, decremented at each relay node, packet dropped at 0
- **Routing metadata:** sender public key, recipient public key, packet UUID
- **Encrypted payload:** the signed transaction body (AES-256-GCM, encrypted to recipient)
- **Relay signature:** each hop signs it passed the packet (creates an audit chain)

Packets propagate opportunistically — devices that receive a packet immediately re-advertise it on their BLE peripheral, making it available for any connected central to pick up and relay forward.

### 4. Asynchronous Transaction Queue & Conflict Resolution
All pending transactions are stored locally in an SQLite database (via `expo-sqlite`) with the following states:

| Status | Meaning |
|--------|---------|
| `QUEUED_LOCAL` | Signed, stored, awaiting first BLE relay opportunity |
| `IN_MESH` | At least one relay hop confirmed, still propagating |
| `GATEWAY_RECEIVED` | A device with internet has picked up the packet |
| `BROADCAST` | Submitted to the blockchain mempool |
| `CONFIRMED` | Finalized on-chain (n confirmations) |
| `FAILED` | TTL expired or double-spend detected |

**Double-spend prevention** is handled by a UTXO-style local ledger. The app tracks all unconfirmed outgoing transactions and deducts them from the spendable balance in real-time. A nonce per sender address ensures on-chain replay protection once broadcast.

### 5. Gateway Auto-Sync
A background task (via `expo-background-fetch` + `expo-task-manager`) constantly watches for connectivity. The moment any participating device — *including relay nodes, not just the original sender* — detects Wi-Fi or cellular access, it:
1. Flushes all `IN_MESH` packets it holds to the configured blockchain RPC endpoint
2. Broadcasts a `GATEWAY_ACK` back through the mesh, updating the status of those transactions on all devices that relayed them
3. Clears its local relay buffer

---

## How It Works — End-to-End Flow

```
[Alice wants to pay Bob ₹200]
        │
        ▼
Alice opens MeinKampf → enters ₹200 → selects "Bump to Pay"
        │
        ▼
Alice and Bob physically bump phones
        │
        ▼
Accelerometer spike detected on both devices simultaneously
        │
        ▼
Both devices begin BLE advertisement with time-windowed nonce
        │
        ▼
Cross-device nonce match → secure peer identified
        │
        ▼
Alice's app signs tx offline (ECDSA, secp256k1)
Tx: { from: Alice_pubkey, to: Bob_pubkey, amount: 200, nonce: N, sig: ... }
        │
        ▼
Signed packet (AES-256-GCM encrypted) transmitted over BLE to Bob
        │
        ▼
Bob's device shows "Payment received — queued for broadcast"
Bob's device stores packet + begins relaying via BLE mesh
        │
        ▼
Packet hops: Bob → Carol → Dave → ... (TTL decrements each hop)
        │
        ▼
Dave's phone gets a 4G bar → Gateway Auto-Sync triggers
        │
        ▼
Packet broadcast to blockchain RPC endpoint
        │
        ▼
GATEWAY_ACK propagates back through mesh
Alice + Bob's apps update: "Confirmed ✓"
```

---

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│                  MeinKampf App                       │
│                                                      │
│  ┌──────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │  Wallet UI   │  │  Mesh UI    │  │  History   │  │
│  │  (Send/Recv) │  │  (Status)   │  │  (TxFeed)  │  │
│  └──────┬───────┘  └──────┬──────┘  └─────┬──────┘  │
│         └─────────────────┴───────────────┘          │
│                           │                          │
│              ┌────────────▼────────────┐             │
│              │    Application Layer    │             │
│              │  useWallet / useMesh /  │             │
│              │  useBump / useQueue     │             │
│              └────────────┬────────────┘             │
│                           │                          │
│    ┌──────────────────────┼──────────────────────┐   │
│    │                      │                      │   │
│    ▼                      ▼                      ▼   │
│ ┌──────────┐     ┌──────────────┐     ┌────────────┐ │
│ │  Crypto  │     │  BLE Engine  │     │  SQLite DB │ │
│ │  Layer   │     │  (PLX Mesh)  │     │  (Queue)   │ │
│ │ (ECDSA / │     │  Central +   │     │  expo-     │ │
│ │  AES)   │     │  Peripheral  │     │  sqlite    │ │
│ └──────────┘     └──────┬───────┘     └────────────┘ │
│                         │                            │
│              ┌──────────▼──────────┐                 │
│              │  Accelerometer      │                 │
│              │  (expo-sensors)     │                 │
│              │  Bump Detection     │                 │
│              └─────────────────────┘                 │
│                                                      │
│  ┌────────────────────────────────────────────────┐  │
│  │  Background Task (expo-background-fetch)       │  │
│  │  Network Monitor → Gateway Flush → ACK Mesh   │  │
│  └────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                           │
              (when internet available)
                           │
                           ▼
              ┌────────────────────────┐
              │  Blockchain RPC Node   │
              │  (EVM / Solana / etc.) │
              └────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | React Native + Expo SDK 51+ | Cross-platform mobile |
| Language | TypeScript | Type safety throughout |
| Routing | Expo Router (file-based) | Screen navigation |
| BLE | `react-native-ble-plx` | Central + Peripheral BLE |
| Sensors | `expo-sensors` (Accelerometer) | Bump detection |
| Local DB | `expo-sqlite` | Transaction queue + ledger |
| Crypto | `noble-secp256k1` + `noble-ciphers` | ECDSA signing, AES-GCM encryption |
| Background | `expo-background-fetch` + `expo-task-manager` | Gateway auto-sync |
| State | Zustand | Global wallet + mesh state |
| Storage | `expo-secure-store` | Private key storage (iOS Keychain / Android Keystore) |
| Network check | `@react-native-community/netinfo` | Connectivity detection |

---

## Key Concepts & Terminology

**Bump Pairing Window:** The 800ms window after an accelerometer spike during which BLE advertisement matching is active. Devices that match within this window are considered co-located and intentional.

**Pairing Nonce:** A short-lived 6-byte value computed as `HMAC(timestamp_rounded_to_1s, device_id_prefix)`. Both devices in a bump compute the same nonce class, enabling cross-matching without prior knowledge of each other.

**Mesh Packet:** The atomic unit of transport. A 256-byte max payload envelope containing: packet UUID, TTL, sender pubkey, recipient pubkey, AES-GCM encrypted transaction body, and relay signature chain.

**Relay Node:** Any MeinKampf device that receives a mesh packet, appends its relay signature, and re-advertises it. Relay nodes do not know the transaction contents (encrypted to recipient only).

**Gateway Device:** Any relay node that detects internet connectivity and submits held packets to the RPC endpoint. It then broadcasts a `GATEWAY_ACK` packet back into the mesh.

**Local Ledger:** The offline-maintained UTXO state. Initialized from the last confirmed on-chain state at app open (if internet available) and updated locally for every queued outgoing transaction.

---

## Security Model

**Key Storage:** Private keys never leave the device. They are generated on first launch using `expo-crypto` (CSPRNG) and stored in the platform secure enclave (`expo-secure-store`).

**Transaction Signing:** Standard ECDSA on secp256k1. The signature covers: sender address, recipient address, amount, nonce, and chain ID.

**Payload Encryption:** Transaction bodies are AES-256-GCM encrypted to the recipient's public key (ECIES scheme). Relay nodes carry fully opaque ciphertexts.

**Relay Authenticity:** Each hop appends an ECDSA signature over `(packet_uuid + relay_pubkey + hop_index)`. This creates a verifiable chain of custody. Gateways can verify no hop has tampered with the packet.

**Replay Protection:** Each transaction includes a per-address monotonic nonce. The on-chain contract (or RPC node) rejects transactions with a nonce already seen.

**BLE Eavesdropping:** BLE advertisements are public; however, the transaction payload is encrypted. The only metadata visible over the air is the packet UUID and TTL — neither reveals sender identity, amount, or recipient.

**Limitation:** The bump pairing model has a theoretical timing attack — a device in close proximity could attempt to match nonces. This is mitigated by the tight 800ms window and the nonce being partially derived from a device-specific component. Full production hardening would require an additional challenge-response over BLE before packet handoff.

---

## Transaction Lifecycle

```
CREATED → SIGNED → QUEUED_LOCAL → [BLE HOP x N] → IN_MESH 
       → GATEWAY_RECEIVED → BROADCAST → CONFIRMED
                                      ↘ FAILED (TTL=0 or double-spend)
```

Every state transition is recorded in the local SQLite `transactions` table with a timestamp and the device ID that caused the transition (from `GATEWAY_ACK` propagation).

---

## Known Constraints & Design Decisions

**BLE Range:** BLE operates at roughly 10–30m in practice. The mesh works in dense crowds (concerts, markets, transit stations) but not sparse environments. This is an inherent physical constraint.

**No Expo Go:** `react-native-ble-plx` requires a custom native build. The app must be run as a Development Build on a physical device. Simulators cannot use Bluetooth.

**iOS Background BLE:** Apple restricts background BLE scanning. The app uses `CBCentralManagerScanOptionAllowDuplicatesKey` in the foreground and relies on peripheral-mode advertisement in the background to stay visible to other nodes. Full background mesh relay is Android-first.

**Blockchain Agnostic (by design):** The transaction format is intentionally chain-agnostic at the mesh layer. The gateway flush module is the only chain-specific component — currently targeting EVM-compatible chains (via `ethers.js`) with a Solana adapter planned.

**No Double-Spend Oracle Offline:** The local ledger prevents naive double-spends from the same device, but there is no way to check the global chain state offline. This is an accepted limitation — the system relies on on-chain finality to reject invalid transactions post-broadcast, similar to how optimistic Layer 2s function.

---

## Project Structure

```
meinkampf/
├── app/                          # Expo Router screens
│   ├── (tabs)/
│   │   ├── wallet.tsx            # Main wallet UI
│   │   ├── history.tsx           # Transaction feed
│   │   └── mesh.tsx              # Mesh status / relay view
│   ├── pay.tsx                   # Send payment flow
│   ├── receive.tsx               # Receive / bump wait screen
│   └── onboarding.tsx            # First launch key generation
│
├── src/
│   ├── ble/
│   │   ├── BLEManager.ts         # react-native-ble-plx wrapper
│   │   ├── MeshRouter.ts         # Packet relay logic
│   │   ├── PairingService.ts     # Bump nonce matching + peer promotion
│   │   └── PacketCodec.ts        # Encode/decode mesh packet wire format
│   │
│   ├── crypto/
│   │   ├── KeyManager.ts         # Key generation, secure storage
│   │   ├── Signer.ts             # ECDSA sign/verify (secp256k1)
│   │   └── Encryptor.ts          # AES-256-GCM ECIES encrypt/decrypt
│   │
│   ├── sensors/
│   │   └── BumpDetector.ts       # Accelerometer spike detection
│   │
│   ├── db/
│   │   ├── schema.ts             # SQLite table definitions
│   │   ├── TransactionRepo.ts    # CRUD for transaction queue
│   │   └── LedgerRepo.ts         # Local UTXO/balance tracking
│   │
│   ├── gateway/
│   │   └── GatewaySync.ts        # Background flush to RPC + ACK relay
│   │
│   ├── store/
│   │   ├── walletStore.ts        # Zustand: balance, address, keys
│   │   └── meshStore.ts          # Zustand: peers, relay queue, status
│   │
│   └── hooks/
│       ├── useWallet.ts
│       ├── useBump.ts
│       ├── useMesh.ts
│       └── useTransactionQueue.ts
│
├── constants/
│   ├── ble.ts                    # UUIDs, TTL defaults, window durations
│   └── chain.ts                  # RPC endpoints, chain IDs
│
├── app.json                      # Expo config with BLE + sensor plugins
└── README.md
```

---

## Getting Started (Dev)

### Prerequisites
- Node.js 20+
- Expo CLI (`npm i -g expo-cli`)
- **Physical Android or iOS device** (BLE does not work on simulators)
- Android: API level 23+ (for runtime Bluetooth permissions)
- iOS: 13+

### Setup

```bash
git clone https://github.com/your-username/meinkampf
cd meinkampf
npm install

# Prebuild native folders (required for BLE + sensors)
npx expo prebuild

# Run on Android
npx expo run:android

# Run on iOS
npx expo run:ios
```

### Testing Mesh Without Multiple Devices

Use `nRF Connect` (Android/iOS) or `LightBlue` (iOS) to simulate a BLE peripheral and validate packet advertisement/reception logic in isolation before multi-device testing.

---

## Roadmap

- [x] Core architecture design
- [ ] Key generation + secure storage
- [ ] Accelerometer bump detection
- [ ] BLE Central + Peripheral dual-mode
- [ ] Pairing nonce matching
- [ ] Mesh packet format + relay engine
- [ ] SQLite transaction queue
- [ ] Local UTXO ledger
- [ ] Wallet UI + balance display
- [ ] Payment creation + signing flow
- [ ] Transaction history feed
- [ ] Gateway auto-sync (background task)
- [ ] EVM broadcast adapter
- [ ] Mesh status visualization screen
- [ ] Solana broadcast adapter
- [ ] iOS background relay (peripheral-only mode)

---

*MeinKampf — because your money shouldn't need bars.*
