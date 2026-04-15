# AGENTS.md — constants/

## Font family strings in Fonts

The font family names in `design.ts` (`'SpaceGrotesk_700Bold'`, `'Inter_400Regular'`, etc.) **must exactly match** the keys loaded in `app/_layout.tsx`'s `useFonts({...})` call. If you add a new font weight, add it to both `_layout.tsx` and `design.ts`.

## `Fonts` tokens are spread objects, not `TextStyle` scalars

Use them as:
```ts
StyleSheet.create({ label: { ...Fonts.labelMd, color: Colors.textPrimary } })
```
Not as:
```ts
style={Fonts.labelMd}  // works but bypasses StyleSheet memoisation
```

## StatusColors / StatusLabels keying

Both maps are typed as `Record<string, string>` (not `Record<TxStatus, string>`). When accessing them from a `TxStatus` value, use the fallback pattern that already exists in the screens:
```ts
const color = StatusColors[tx.status] ?? Colors.textTertiary;
```

## `GATEWAY_ACK_PREFIX` is not currently used

`GATEWAY_ACK_PREFIX = 'GWACK'` is defined but not referenced anywhere in the codebase. It is reserved for a future acknowledgement protocol.

## Nonce bucket arithmetic

`PAIRING_NONCE_WINDOW_S = 1` means the nonce bucket changes every second. Two devices must bump within the same 1-second window to produce matching nonces. This is intentionally tight — widening it increases the risk of false-positive pairings.

## BLE UUIDs use the full 128-bit Bluetooth base form

`0000FFF0-0000-1000-8000-00805F9B34FB` — do not shorten to `FFF0`. `react-native-ble-plx` on Android requires full UUIDs for filtering.
