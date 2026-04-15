# AGENTS.md — app/

## The filename/label mismatch

`(tabs)/history.tsx` **renders a Settings screen**, not a history screen. The tab is labelled "SETTINGS" in `(tabs)/_layout.tsx`. The actual transaction history is `ledger.tsx`.

Do not rename `history.tsx` without updating `(tabs)/_layout.tsx` — Expo Router derives the tab name from the filename.

## `send.tsx` writes directly to SQLite

After signing, `send.tsx` does its own `db.runSync` insert into `relay_buffer` rather than going through `useTransactionQueue`. This is intentional — send has additional packet-building logic not captured in the hook.

## `receive.tsx` BLE peripheral call

`startAdvertising` is called with `null` as the first argument (no initial packet to advertise) and an empty `onPacketWritten` callback. Packets written by a sender are handled by `MeshRouter` via `useMesh` — receive.tsx only cares about detecting a bump and reading a packet via `startScanning`.

## `peerAddress` derivation in send.tsx

The peer address shown at confirm step is **not** a proper `deriveAddress()` result. It is computed as `'0x' + pubKey.slice(2, 42)` (first 20 bytes of pubKey after the `0x` prefix). This is a UX approximation for display only; the actual `to` field on the transaction uses this value.

## Navigation in ledger.tsx

`ledger` is pushed via `router.push('/ledger')` from `wallet.tsx`. It is registered as `presentation: 'card'` in the root layout. Back navigation uses `router.back()`.

## Fonts must be loaded before rendering any styled component

The `fontsLoaded` gate in `_layout.tsx` prevents React from mounting any screen before `SpaceGrotesk` and `Inter` are available. Never bypass this gate — text will be invisible (fallback system font may not match any `fontFamily` in the design system).

## History screen local toggle state

The `meshRelayEnabled` and `gatewaySync` toggles in `history.tsx` are **local React state only**. They do not call `BLEManager`, `GatewaySync`, or any store. Wiring them to actual functionality is a future task.
