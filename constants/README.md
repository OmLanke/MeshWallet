# constants/ — Design System & App-Wide Constants

Three files. All screens import from here — no hardcoded values in screen files.

## `design.ts`

The complete visual design system. Exports:

### `Colors`

Tonal dark background stack plus semantic signal colors.

| Token | Hex | Usage |
|---|---|---|
| `bg` | `#09121F` | App background (deepest) |
| `card` | `#111827` | Primary card level |
| `card2` | `#172032` | Elevated cards, inputs |
| `card3` | `#1E2A3F` | Innermost elements, track fills |
| `border` | `#1E2D45` | Ghost borders |
| `borderFaint` | `#162030` | Near-invisible separators |
| `blue` | `#2563EB` | Primary CTAs, active states |
| `blueLight` | `#3B82F6` | Blue text/icons on dark bg |
| `blueFill` | `#0D1F3C` | Tinted background for blue states |
| `orange` | `#F59E0B` | Queued/pending states |
| `orangeFill` | `#1C1407` | Tinted background for orange states |
| `orangeDark` | `#EE9800` | Slightly darker amber |
| `green` | `#10B981` | Confirmed/success |
| `greenFill` | `#0D2B20` | Tinted background for green states |
| `red` | `#EF4444` | Failed/error |
| `textPrimary` | `#FFFFFF` | Primary text |
| `textSecondary` | `#94A3B8` | Secondary text |
| `textTertiary` | `#475569` | Tertiary / muted text |
| `textMuted` | `#2D3F55` | Nearly invisible text |

### `Fonts`

All `StyleSheet`-spread-ready objects (`{ fontFamily, fontSize, lineHeight }`). Import and spread in `StyleSheet.create`:

```ts
import { Fonts } from '../../constants/design';
// ...
titleText: { ...Fonts.headlineMd, color: Colors.textPrimary }
```

| Token | Family | Size |
|---|---|---|
| `displayLg` | SpaceGrotesk_700Bold | 36 |
| `displayMd` | SpaceGrotesk_700Bold | 28 |
| `headlineLg` | SpaceGrotesk_700Bold | 22 |
| `headlineMd` | SpaceGrotesk_600SemiBold | 18 |
| `headlineSm` | SpaceGrotesk_600SemiBold | 15 |
| `titleLg` | SpaceGrotesk_600SemiBold | 13 |
| `bodyLg` | Inter_400Regular | 15 |
| `bodyMd` | Inter_400Regular | 13 |
| `bodySm` | Inter_400Regular | 11 |
| `labelLg` | Inter_600SemiBold | 12 |
| `labelMd` | Inter_700Bold | 10 (letterSpacing 1.2) |
| `labelSm` | Inter_600SemiBold | 9 (letterSpacing 1.5) |
| `mono` | Inter_400Regular | 11 |

### `Radius`

| Token | Value |
|---|---|
| `sm` | 6 |
| `md` | 10 |
| `lg` | 14 |
| `xl` | 20 |

### `Spacing`

| Token | Value |
|---|---|
| `xs` | 4 |
| `sm` | 8 |
| `md` | 14 |
| `lg` | 20 |
| `xl` | 28 |

### `StatusColors` and `StatusLabels`

Maps `TxStatus` strings to display colors and human-readable labels. Used in `wallet.tsx` (`TxRow`) and `ledger.tsx` (`StatusBadge`).

| Status | Color | Label |
|---|---|---|
| `QUEUED_LOCAL` | `Colors.textTertiary` | QUEUED LOCAL |
| `IN_MESH` | `Colors.orange` | MESH PENDING • BROADCAST SEARCHING... |
| `GATEWAY_RECEIVED` | `Colors.blueLight` | SYNCED • VERIFIED |
| `BROADCAST` | `Colors.blueLight` | SYNCED • VERIFIED |
| `CONFIRMED` | `Colors.green` | SYNCED • VERIFIED BY NODES |
| `FAILED` | `Colors.red` | FAILED |

---

## `ble.ts`

BLE UUIDs and mesh protocol parameters.

| Export | Value | Notes |
|---|---|---|
| `BLE_SERVICE_UUID` | `0000FFF0-0000-1000-8000-00805F9B34FB` | Main GATT service |
| `BLE_TX_CHAR_UUID` | `0000FFF1-...` | Writable by central (sender pushes packets here) |
| `BLE_RX_CHAR_UUID` | `0000FFF2-...` | Readable by central (peripheral exposes packets here) |
| `BLE_ACK_CHAR_UUID` | `0000FFF3-...` | Readable/notify (acknowledgements) |
| `MESH_DEFAULT_TTL` | `12` | Max hops a packet can traverse |
| `BUMP_SPIKE_THRESHOLD` | `2.5` | Accelerometer magnitude threshold (g-force) |
| `BUMP_PAIRING_WINDOW_MS` | `800` | Debounce window after a bump event (ms) |
| `PAIRING_NONCE_WINDOW_S` | `1` | Time bucket size for pairing nonce (seconds) |
| `MAX_PACKET_SIZE_BYTES` | `512` | Maximum BLE packet size |
| `RELAY_BUFFER_MAX` | `50` | Maximum packets held in relay buffer at once |

---

## `chain.ts`

Ethereum/EVM chain configuration.

| Export | Value | Notes |
|---|---|---|
| `DEFAULT_CHAIN_ID` | `11155111` | Sepolia testnet |
| `RPC_URL` | `https://rpc.sepolia.org` | Used by GatewaySync for provider |
| `GATEWAY_ACK_PREFIX` | `'GWACK'` | Prefix for gateway acknowledgement messages |
