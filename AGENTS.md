# AGENTS.md — meinkampf/ (app root)

## What this directory is

The Expo app. All code changes belong here. The repo root (`mkwallet/`) holds only docs.

## Entry point

`index.ts` → `app/_layout.tsx` (the actual root via Expo Router).

## First import rule

`app/_layout.tsx` **must** import `../polyfills` as its very first line. Moving or delaying this import breaks `global.Buffer` and `react-native-get-random-values`, which silently crashes `@noble/secp256k1`, `@noble/ciphers`, and `ethers`.

## Startup sequence (what _layout.tsx does)

1. Load fonts (`SpaceGrotesk` + `Inter`) via `useFonts`
2. Block on `fontsLoaded` — shows spinner until true
3. Call `initSchema()` (synchronous SQLite DDL)
4. Call `registerGatewayTask()` (background fetch — non-fatal if it throws)
5. Check `hasKeys()` → route to `/(tabs)/wallet` or `/onboarding`
6. Populate `walletStore` with address + publicKey from `KeyManager`

## Screen map

| File | Route | Tab label | What it actually renders |
|---|---|---|---|
| `app/onboarding.tsx` | `/onboarding` | — | First-launch key generation |
| `app/(tabs)/wallet.tsx` | `/(tabs)/wallet` | WALLET | Balance card, recent 3 txs, SEND/RECEIVE buttons |
| `app/(tabs)/send.tsx` | `/(tabs)/send` | SEND | 4-step flow: input → scanning → confirm → success |
| `app/(tabs)/mesh.tsx` | `/(tabs)/mesh` | NETWORK | BLE mesh topology, relay toggle, event log |
| `app/(tabs)/history.tsx` | `/(tabs)/settings` | SETTINGS | Queue status + module toggles (NOT transaction history) |
| `app/receive.tsx` | `/receive` | — | QR code display + bump receive toggle |
| `app/ledger.tsx` | `/ledger` | — | Full tx history FlatList with stats; pushed from wallet |

**Critical naming trap**: The file `history.tsx` renders a **Settings / System Protocol** screen. It is tab-labelled "SETTINGS". The actual transaction history lives in `ledger.tsx`.

## Navigation rules

- `ledger` is presented as `presentation: 'card'` (stack push from wallet "VIEW ALL LEDGER" button)
- `receive` is a plain stack screen (back button visible)
- `onboarding` is replaced (not pushed) — no back navigation

## New Architecture

`newArchEnabled: false` in `app.json`. Do not flip this without testing the entire BLE peripheral path.

## After any `app.json` change

```bash
npx expo prebuild --clean
```

Never hand-edit `android/` or `ios/` folders.

## Design system

All screens import from `constants/design.ts`. Never hardcode color strings or font families in screen files. Fonts must be loaded before rendering (gated by `fontsLoaded`).

## Module docs

- `app/` screens: `app/README.md`
- Constants: `constants/README.md`
- BLE layer: `src/ble/README.md`
- Crypto: `src/crypto/README.md`
- Database: `src/db/README.md`
- Gateway: `src/gateway/README.md`
- Sensors: `src/sensors/README.md`
- Stores: `src/store/README.md`
- Hooks: `src/hooks/README.md`
