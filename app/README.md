# app/ — Screens

Expo Router file-based routing. All screens use `SafeAreaView` with `edges={['top']}` (except `onboarding` which also includes `'bottom'`). All screens import colours and fonts from `../../constants/design` (or `../constants/design` for non-tab screens).

## Files

### `_layout.tsx` (root Stack)

Bootstraps the entire app. Responsibilities:

1. Imports `../polyfills` — must remain the first line
2. Loads `SpaceGrotesk` (400/500/600/700) and `Inter` (400/500/600/700) via `useFonts`
3. Shows `ActivityIndicator` until fonts are loaded
4. Calls `initSchema()` then `registerGatewayTask()` (non-fatal)
5. Checks `hasKeys()` and routes to `/(tabs)/wallet` or `/onboarding`
6. Populates `walletStore` with address and hex-encoded public key

Stack screens registered: `onboarding`, `(tabs)`, `receive`, `ledger` (`presentation: 'card'`).

### `(tabs)/_layout.tsx`

Renders `<Tabs>` with 4 tabs. Tab bar: height 64, dark background, `Colors.blueLight` active tint.

| Tab name | File | Icon | Label |
|---|---|---|---|
| `wallet` | `wallet.tsx` | `wallet-outline` | WALLET |
| `send` | `send.tsx` | `arrow-up-outline` | SEND |
| `mesh` | `mesh.tsx` | `access-point-network` | NETWORK |
| `history` | `history.tsx` | `settings-outline` | SETTINGS |

### `(tabs)/wallet.tsx`

Main dashboard. Reads from `walletStore` (address, balance, pendingOutgoing) and `meshStore` (connectedPeers). Loads the 3 most recent transactions via `getRecentTransactions(address, 3)` on mount.

Sections rendered:
- Header with node count
- Offline/mesh mode banner
- Balance card with SEND and RECEIVE buttons
- Security perimeter card (static display)
- Recent activity (up to 3 `TxRow` components)
- Mini bar chart (static decorative)

Navigation: SEND → `/(tabs)/send`, RECEIVE → `/receive`, "VIEW ALL LEDGER" → `/ledger`.

### `(tabs)/send.tsx`

4-step payment flow managed by local `step` state (`'input' | 'scanning' | 'confirm' | 'success'`).

**input**: Enter BTC amount → "READY TO BUMP" button → transitions to `scanning`

**scanning**: Calls `startPairingMode(onPeerFound)`. Displays animated `PairingLine` component with progress bar. On peer found: stops pairing mode, sets `peerPubKey` + `peerAddress` (derived as `'0x' + pubKey.slice(2, 42)`), transitions to `confirm`.

**confirm**: Displays transaction details. On "CONFIRM & BROADCAST":
1. Gets next nonce from `getNextNonce(address)`
2. Signs with `signTransaction(tx)`
3. Stores with `addTransaction(signed)`
4. Encrypts payload with `encryptToRecipient(JSON.stringify(signed), peerPubKey)`
5. Builds `MeshPacket` and inserts directly into `relay_buffer` via `db.runSync`
6. Transitions to `success`

**success**: Auto-resets to `input` after 2500ms.

### `(tabs)/mesh.tsx`

Network topology screen. Local `relayEnabled` boolean toggle drives `useMesh(relayEnabled)`. Reads `connectedPeers`, `isScanning`, `eventLog` from `meshStore`.

Renders: status banner, topology map (static node diagram), nearby node count (`Math.max(peerCount, 3)` shown), mesh routing toggle (`Switch`), signal strength bar (static −62 dBm), packet propagation hops (static), live event log (last 8 entries from `meshStore.eventLog`).

### `(tabs)/history.tsx` — **Settings screen**

Despite the filename, this renders a **System_Protocol / Settings** screen. It does **not** show transaction history.

Content:
- Queue status card: live count of unforwarded packets from `relay_buffer` (polled every 4 s via `db.getFirstSync`)
- Module configuration: Encryption Key Management row, Mesh Relay Mode toggle, Gateway Auto-Sync toggle (both toggles are local state only — no wiring to BLEManager or GatewaySync)
- Manual Sync (disabled/greyed)
- Build info card: BUILD_REF, AUTH_PROTOCOL, CORE_TEMP, truncated wallet address

### `onboarding.tsx`

First-launch screen. Single CTA "INITIALIZE VAULT":
1. Calls `generateAndStoreKeyPair()`
2. Stores `onboarding_complete = 'true'` in SecureStore
3. Calls `setWallet(addr, publicKey)` on walletStore
4. Replaces navigation to `/(tabs)/wallet` after 1500ms

Shows address confirmation card while navigating away.

### `receive.tsx`

Stack screen (back button). Two modes depending on `bumping` toggle:

- **Normal**: QR code (`react-native-qrcode-svg`, size 180) of wallet address, share button
- **Bumping on**: Calls `startAdvertising(null, callback)` to become a BLE peripheral. `useBump` fires `startScanning` on bump; sets `incomingMsg` if a packet with matching `recipientPubKey` arrives

### `ledger.tsx`

Full transaction history. Pushed from wallet.

- Loads all txs via `getTransactionsByAddress(address)` at render time
- Pull-to-refresh via `RefreshControl`
- Stats row: total / pending (`QUEUED_LOCAL` + `IN_MESH`) / confirmed (`CONFIRMED` + `BROADCAST`) / sent
- `FlatList` of `TxRow` items with `Separator` between rows and `EmptyState` component when empty
- `StatusBadge` component uses `StatusColors` + `StatusLabels` from `constants/design`
