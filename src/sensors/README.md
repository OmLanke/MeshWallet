# src/sensors/ — Bump Detection

Single file: `BumpDetector.ts`. Detects device physical bumps using the accelerometer to trigger the BLE pairing flow.

## How it works

1. Sets accelerometer update interval to 50ms (20Hz)
2. On each reading, computes magnitude: `√(x² + y² + z²)`
3. If `magnitude > BUMP_SPIKE_THRESHOLD (2.5)` and at least `BUMP_PAIRING_WINDOW_MS (800ms)` has passed since the last bump, fires `onBump` and updates `lastBumpTime`

The magnitude includes gravity (~1g at rest). A firm bump produces a spike well above 2.5g.

## Exports

**`startBumpDetection(onBump: () => void): void`**
- Calls `Accelerometer.setUpdateInterval(50)` then `Accelerometer.addListener`.
- Stores the subscription in the module-level `subscription` variable.
- If called while already active, starts a second subscription (no guard). Callers must ensure they call `stopBumpDetection` before calling `startBumpDetection` again.

**`stopBumpDetection(): void`**
- Calls `subscription.remove()` and sets `subscription = null`.
- No-ops if already stopped.

## Module-level state

```ts
let subscription: ... | null = null;
let lastBumpTime = 0;
```

Both are module-level singletons. `lastBumpTime` persists across start/stop cycles — this is intentional to prevent re-triggering if the detector is toggled rapidly.

## Used by

- `PairingService.startPairingMode` — starts bump detection, on bump starts BLE scan for pairing
- `useBump` hook — React wrapper that starts/stops detection based on `enabled` prop
