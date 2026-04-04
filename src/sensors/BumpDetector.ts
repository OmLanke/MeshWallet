import { Accelerometer } from 'expo-sensors';
import { BUMP_SPIKE_THRESHOLD, BUMP_PAIRING_WINDOW_MS } from '../../constants/ble';

type BumpCallback = () => void;

let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;
let lastBumpTime = 0;

export function startBumpDetection(onBump: BumpCallback): void {
  Accelerometer.setUpdateInterval(50); // 20Hz is sufficient for impact detection

  subscription = Accelerometer.addListener(({ x, y, z }) => {
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();

    // magnitude > threshold and not a duplicate event within debounce window
    if (magnitude > BUMP_SPIKE_THRESHOLD && now - lastBumpTime > BUMP_PAIRING_WINDOW_MS) {
      lastBumpTime = now;
      onBump();
    }
  });
}

export function stopBumpDetection(): void {
  if (subscription) {
    subscription.remove();
    subscription = null;
  }
}
