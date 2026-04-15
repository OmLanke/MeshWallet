# AGENTS.md — src/sensors/

## No guard against double-start

`startBumpDetection` does not check if `subscription` is already set. Calling it twice creates two active listeners. The second call will overwrite `subscription`, making the first listener unremovable. Always call `stopBumpDetection()` before `startBumpDetection()` if there's any chance it was already started.

`useBump` handles this correctly via the `useEffect` cleanup: it calls `stopBumpDetection` in the cleanup function before the effect re-runs.

## Requires physical device

`expo-sensors` Accelerometer does not fire on iOS Simulator or Android Emulator unless explicitly simulated. For simulator testing, use `Accelerometer.setSimulatedValue({ x: 0, y: 3.0, z: 0 })` in a test build.

## `lastBumpTime` is never reset

Module-level `let lastBumpTime = 0` persists for the app lifetime. After a bump, the detector won't fire again for 800ms (the debounce window), even if `startBumpDetection` is called again in between. This is correct behavior — it prevents false double-fires.

## Threshold tuning

`BUMP_SPIKE_THRESHOLD = 2.5` is in g-force units (the accelerometer returns values where 1.0 ≈ 1g). At rest, magnitude ≈ 1.0 (gravity). A firm double-tap on a desk is ~3–4g. Adjust in `constants/ble.ts` — never hardcode the value in this file.

## `expo-sensors` plugin must be in `app.json`

`"expo-sensors"` is listed in `plugins` in `app.json`. This is required for the native `Accelerometer` module to be available. If you see `NativeModule ExpoSensors is null`, the prebuild was not run after adding the plugin.
