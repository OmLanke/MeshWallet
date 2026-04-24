import { BleManager, Device, BleError, State } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid } from 'react-native';
import * as BLEAdvertiser from 'react-native-ble-advertiser';
import {
  BLE_SERVICE_UUID,
  BLE_TX_CHAR_UUID,
  BLE_RX_CHAR_UUID,
} from '../../constants/ble';
import { decodePacket, encodePacket, MeshPacket } from './PacketCodec';
import { Buffer } from 'buffer';

const PLATFORM = Platform.OS === 'ios' ? 'iOS' : 'Android';
const TAG = `[BLEManager/${PLATFORM}]`;

let _bleManager: BleManager | null = null;
function getBleManager(): BleManager {
  if (!_bleManager) _bleManager = new BleManager();
  return _bleManager;
}

// Waits until BLE is in PoweredOn state. Rejects if it's PoweredOff or Unsupported.
export function waitForPoweredOn(timeoutMs = 10_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const manager = getBleManager();
    const timer = setTimeout(() => {
      sub.remove();
      reject(new Error('BLE PoweredOn timeout'));
    }, timeoutMs);

    const sub = manager.onStateChange((state: State) => {
      console.log(TAG, 'BLE state changed:', state);
      if (state === State.PoweredOn) {
        clearTimeout(timer);
        sub.remove();
        resolve();
      } else if (state === State.PoweredOff) {
        clearTimeout(timer);
        sub.remove();
        reject(new Error('Bluetooth is powered off'));
      } else if (state === State.Unsupported) {
        clearTimeout(timer);
        sub.remove();
        reject(new Error('Bluetooth not supported on this device'));
      }
    }, true); // true = emit current state immediately
  });
}

export async function requestBLEPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const apiLevel = parseInt(String(Platform.Version), 10);

  if (apiLevel < 31) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }

  const results = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
  ]);

  const allGranted = Object.values(results).every((r) => r === PermissionsAndroid.RESULTS.GRANTED);
  console.log(TAG, 'BLE permissions result:', allGranted ? 'ALL GRANTED' : 'SOME DENIED', JSON.stringify(results));
  return allGranted;
}

// ─── Central: Scanning ───────────────────────────────────────────────────────

export function startScanning(
  onPacketReceived: (packet: MeshPacket, device: Device) => void,
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void,
): void {
  console.log(TAG, 'startScanning — waiting for BLE PoweredOn...');
  waitForPoweredOn().then(() => _doStartScanning(onPacketReceived, onDeviceSeen)).catch((err: Error) => {
    console.error(TAG, 'startScanning — BLE not ready:', err.message);
  });
}

function _doStartScanning(
  onPacketReceived: (packet: MeshPacket, device: Device) => void,
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void,
): void {
  console.log(TAG, 'startScanning — BLE ready, filtering for service UUID:', BLE_SERVICE_UUID);
  getBleManager().startDeviceScan(
    [BLE_SERVICE_UUID],
    { allowDuplicates: true },
    async (error: BleError | null, device: Device | null) => {
      if (error) {
        console.warn(TAG, 'startDeviceScan error:', error.message, 'errorCode:', error.errorCode);
        return;
      }
      if (!device) return;

      console.log(TAG, 'Device found during scan — id:', device.id, 'name:', device.name ?? '(none)', 'rssi:', device.rssi);

      // Notify immediately — before any connect attempt — so peer count updates right away
      if (onDeviceSeen) onDeviceSeen(device.id, device.name ?? null, device.rssi ?? null);

      try {
        console.log(TAG, 'Connecting to', device.id, '...');
        const connected = await device.connect({ timeout: 5000 });
        console.log(TAG, 'Connected to', device.id, '— discovering services...');
        await connected.discoverAllServicesAndCharacteristics();

        const characteristic = await connected.readCharacteristicForService(
          BLE_SERVICE_UUID,
          BLE_RX_CHAR_UUID,
        );

        if (characteristic.value) {
          const decoded = Buffer.from(characteristic.value, 'base64').toString('utf8');
          const packet = decodePacket(decoded);
          if (packet) {
            console.log(TAG, 'Packet decoded from', device.id, '— packetId:', packet.packetId, 'ttl:', packet.ttl);
            onPacketReceived(packet, device);
          } else {
            console.warn(TAG, 'Failed to decode packet from', device.id, '— raw:', decoded.slice(0, 80));
          }
        } else {
          console.log(TAG, 'RX characteristic value is null on', device.id);
        }

        await connected.cancelConnection();
      } catch (err: any) {
        console.warn(TAG, 'startScanning connect/read error for', device.id, '—', err?.message ?? err);
      }
    },
  );
}

export function stopScanning(): void {
  console.log(TAG, 'stopScanning called');
  getBleManager().stopDeviceScan();
}

// Lightweight peer discovery — no connect, no packet decode.
// Fires onDeviceFound the first time we see each device advertising BLE_SERVICE_UUID.
export function scanForPeers(
  onDeviceFound: (deviceId: string, deviceName: string | null) => void,
): void {
  console.log(TAG, 'scanForPeers — waiting for BLE PoweredOn...');
  const seenThisScan = new Set<string>();
  waitForPoweredOn().then(() => {
    console.log(TAG, 'scanForPeers — BLE ready, scanning for UUID:', BLE_SERVICE_UUID);
    getBleManager().startDeviceScan(
      [BLE_SERVICE_UUID],
      { allowDuplicates: false },
      (error: BleError | null, device: Device | null) => {
        if (error) {
          console.warn(TAG, 'scanForPeers error — code:', error.errorCode, 'msg:', error.message);
          return;
        }
        if (!device) return;
        console.log(TAG, 'scanForPeers — device seen:', device.id, 'name:', device.name ?? '(none)', 'rssi:', device.rssi, 'mfr:', device.manufacturerData ? device.manufacturerData.slice(0, 8) : 'none');
        if (seenThisScan.has(device.id)) return;
        seenThisScan.add(device.id);
        console.log(TAG, 'scanForPeers — NEW peer found:', device.id, device.name ?? '(none)');
        onDeviceFound(device.id, device.name ?? null);
      },
    );
  }).catch((err: Error) => {
    console.error(TAG, 'scanForPeers — BLE not ready:', err.message);
  });
}

export async function writePacketToDevice(
  deviceId: string,
  packet: MeshPacket,
): Promise<boolean> {
  try {
    console.log(TAG, 'writePacketToDevice — connecting to', deviceId);
    const device = await getBleManager().connectToDevice(deviceId, { timeout: 5000 });
    await device.discoverAllServicesAndCharacteristics();

    const encoded = Buffer.from(encodePacket(packet)).toString('base64');

    await device.writeCharacteristicWithResponseForService(
      BLE_SERVICE_UUID,
      BLE_TX_CHAR_UUID,
      encoded,
    );

    await device.cancelConnection();
    console.log(TAG, 'writePacketToDevice — packet written to', deviceId);
    return true;
  } catch (err: any) {
    console.warn(TAG, 'writePacketToDevice — failed for', deviceId, ':', err?.message ?? err);
    return false;
  }
}

// ─── Peripheral: Advertising ─────────────────────────────────────────────────
// Uses react-native-ble-advertiser for true BLE peripheral advertising on both
// iOS (CBPeripheralManager) and Android (BluetoothLeAdvertiser).
// The service UUID in the advertisement allows scanners using [BLE_SERVICE_UUID]
// filter to discover this device without requiring a GATT connection.

// MeinKampf company ID — used for manufacturer-specific data in the advertisement
const MK_COMPANY_ID = 0x4d4b; // ASCII 'MK'

let isAdvertising = false;

export async function startAdvertising(
  _currentPacket: MeshPacket | null,
  _onPacketWritten: (packet: MeshPacket) => void,
): Promise<void> {
  if (isAdvertising) {
    console.log(TAG, 'startAdvertising — already advertising, skipping');
    return;
  }
  try {
    if (Platform.OS === 'android') {
      const ok = await requestBLEPermissions();
      if (!ok) {
        console.warn(TAG, 'startAdvertising — BLE permissions denied on Android');
        return;
      }
    }
    console.log(TAG, 'startAdvertising — starting BLE advertisement for service UUID:', BLE_SERVICE_UUID);
    BLEAdvertiser.setCompanyId(MK_COMPANY_ID);
    await BLEAdvertiser.broadcast(BLE_SERVICE_UUID, [0x4d, 0x4b], {
      advertiseMode: 2, // ADVERTISE_MODE_LOW_LATENCY
      txPowerLevel: 3,  // ADVERTISE_TX_POWER_HIGH
      connectable: false,
      includeDeviceName: false,
      includeTxPowerLevel: false,
    });
    isAdvertising = true;
    console.log(TAG, 'startAdvertising — ACTIVE, broadcasting service UUID:', BLE_SERVICE_UUID);
  } catch (err: any) {
    console.error(TAG, 'startAdvertising — FAILED:', err?.message ?? err);
  }
}

export async function updateAdvertisedPacket(_packet: MeshPacket): Promise<void> {
  // Packet content not embedded in advertisement — discovery-only mode
}

export async function stopAdvertising(): Promise<void> {
  if (!isAdvertising) return;
  try {
    await BLEAdvertiser.stopBroadcast();
    isAdvertising = false;
    console.log(TAG, 'stopAdvertising — stopped');
  } catch (err: any) {
    console.error(TAG, 'stopAdvertising — error:', err?.message ?? err);
  }
}

export function isCurrentlyAdvertising(): boolean {
  return isAdvertising;
}
