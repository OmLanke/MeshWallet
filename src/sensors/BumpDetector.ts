import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { BUMP_SPIKE_THRESHOLD, BUMP_PAIRING_WINDOW_MS } from '../../constants/ble';

const PLATFORM = Platform.OS === 'ios' ? 'iOS' : 'Android';
const TAG = `[BumpDetector/${PLATFORM}]`;

type BumpCallback = () => void;

let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;
let lastBumpTime = 0;

export function startBumpDetection(onBump: BumpCallback): void {
  console.log(TAG, 'Starting accelerometer listener — threshold:', BUMP_SPIKE_THRESHOLD);
  Accelerometer.setUpdateInterval(50); // 20 Hz

  subscription = Accelerometer.addListener(({ x, y, z }) => {
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();

    if (magnitude > BUMP_SPIKE_THRESHOLD && now - lastBumpTime > BUMP_PAIRING_WINDOW_MS) {
      console.log(TAG, 'BUMP DETECTED! magnitude=', magnitude.toFixed(3));
      lastBumpTime = now;
      onBump();
    }
  });
}

export function stopBumpDetection(): void {
  console.log(TAG, 'Stopping accelerometer listener');
  if (subscription) {
    subscription.remove();
    subscription = null;
  }
}
