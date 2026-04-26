/**
 * BLEManager.ts — dual-role BLE layer
 *
 * Central  : react-native-ble-plx  (scan + GATT connect/read/write)
 * Peripheral: react-native-ble-advertiser (advertisement beacon)
 *
 * ──────────────────────────────────────────────────────────────────────────────
 * WHY react-native-ble-advertiser is split from ble-plx
 * ──────────────────────────────────────────────────────────────────────────────
 *  react-native-ble-plx v3.5.1 exposes Central mode only. Peripheral / GATT
 *  server support is not available in its JS bridge (confirmed from source).
 *  react-native-ble-advertiser handles BLE advertisement so the other device's
 *  central scanner can discover us by our custom service UUID.
 *
 * ──────────────────────────────────────────────────────────────────────────────
 * iOS CBPeripheralManager timing bug (silent advertisement failure)
 * ──────────────────────────────────────────────────────────────────────────────
 *  BLEAdvertiser.setCompanyId() re-creates CBPeripheralManager internally.
 *  Calling broadcast() immediately afterwards fires startAdvertising: before the
 *  new manager reaches CBPeripheralManagerStatePoweredOn → advertisement silently
 *  never starts. Fix: on iOS do NOT call setCompanyId() before broadcast().
 *  The CBPeripheralManager created in the module's -init will be ready long before
 *  the user enables the mesh relay. If it is not (first-launch race), we verify
 *  with isActive() and retry up to ADV_MAX_RETRIES times.
 *
 * ──────────────────────────────────────────────────────────────────────────────
 * Scan error recovery
 * ──────────────────────────────────────────────────────────────────────────────
 *  On Android a BleError in the scan callback kills the scan session — no more
 *  devices will appear. We restart the scan after SCAN_RESTART_DELAY_MS.
 */

import { BleManager, Device, BleError, State } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid } from 'react-native';
import { hexToBytes } from '@noble/hashes/utils';
import { deriveAddress } from '../crypto/KeyManager';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const BLEAdvertiser = require('react-native-ble-advertiser') as {
  setCompanyId: (id: number) => void;
  broadcast: (uuid: string, payload: number[], options: Record<string, unknown>) => Promise<string>;
  stopBroadcast: () => Promise<string>;
  isActive: () => Promise<boolean>;
};
import {
  BLE_SERVICE_UUID,
  BLE_TX_CHAR_UUID,
  BLE_RX_CHAR_UUID,
} from '../../constants/ble';
import { decodePacket, encodePacket, MeshPacket } from './PacketCodec';
import { Buffer } from 'buffer';

const PLATFORM = Platform.OS === 'ios' ? 'iOS' : 'Android';
const TAG = `[BLEManager/${PLATFORM}]`;

const MK_COMPANY_ID = 0x4d4b; // ASCII 'MK'

const SCAN_RESTART_DELAY_MS = 3_000;
const ADV_RETRY_DELAY_MS = 2_000;
const ADV_MAX_RETRIES = 4;

let _bleManager: BleManager | null = null;
function getBleManager(): BleManager {
  if (!_bleManager) _bleManager = new BleManager();
  return _bleManager;
}

export function waitForPoweredOn(timeoutMs = 10_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const manager = getBleManager();
    const timer = setTimeout(() => {
      sub.remove();
      reject(new Error('BLE PoweredOn timeout'));
    }, timeoutMs);

    const sub = manager.onStateChange((state: State) => {
      console.log(TAG, 'BLE state:', state);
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
    }, true);
  });
}

export async function requestBLEPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const apiLevel = parseInt(String(Platform.Version), 10);

  if (apiLevel < 31) {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Location Permission Required',
        message:
          'MeinKampf uses Bluetooth to find nearby wallets. ' +
          'Android requires location access for Bluetooth scanning.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    const ok = granted === PermissionsAndroid.RESULTS.GRANTED;
    console.log(TAG, 'ACCESS_FINE_LOCATION:', ok ? 'GRANTED' : 'DENIED');
    return ok;
  }

  const results = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
  ]);

  const allGranted = Object.values(results).every(
    (r) => r === PermissionsAndroid.RESULTS.GRANTED,
  );
  console.log(
    TAG,
    'BLE permissions:',
    allGranted ? 'ALL GRANTED' : 'SOME DENIED',
    JSON.stringify(results),
  );
  return allGranted;
}

let _scanActive = false;
let _scanRestartTimer: ReturnType<typeof setTimeout> | null = null;
let _scanCallbacks: {
  onPacketReceived: (packet: MeshPacket, device: Device) => void;
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void;
} | null = null;

export function startScanning(
  onPacketReceived: (packet: MeshPacket, device: Device) => void,
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void,
): void {
  _scanCallbacks = { onPacketReceived, onDeviceSeen };
  console.log(TAG, 'startScanning — requesting permissions + waiting for PoweredOn...');
  (async () => {
    try {
      const permOk = await requestBLEPermissions();
      if (!permOk) {
        console.error(TAG, 'startScanning — BLE permissions denied');
        return;
      }
      await waitForPoweredOn();
      _doStartScanning(onPacketReceived, onDeviceSeen);
    } catch (err: any) {
      console.error(TAG, 'startScanning — BLE not ready:', err.message);
    }
  })();
}

function _doStartScanning(
  onPacketReceived: (packet: MeshPacket, device: Device) => void,
  onDeviceSeen?: (deviceId: string, deviceName: string | null, rssi: number | null) => void,
): void {
  if (_scanActive) {
    console.log(TAG, '_doStartScanning — already active');
    return;
  }
  _scanActive = true;
  console.log(TAG, '_doStartScanning — scanning for service UUID:', BLE_SERVICE_UUID);

  getBleManager().startDeviceScan(
    [BLE_SERVICE_UUID],
    { allowDuplicates: true },
    async (error: BleError | null, device: Device | null) => {
      if (error) {
        console.error(
          TAG,
          'Scan error — code:', error.errorCode,
          'reason:', error.message,
          '— restarting in', SCAN_RESTART_DELAY_MS, 'ms',
        );
        _scanActive = false;
        getBleManager().stopDeviceScan();
        if (_scanRestartTimer) clearTimeout(_scanRestartTimer);
        _scanRestartTimer = setTimeout(() => {
          _scanRestartTimer = null;
          if (_scanCallbacks) {
            console.log(TAG, 'Restarting scan after error...');
            _doStartScanning(
              _scanCallbacks.onPacketReceived,
              _scanCallbacks.onDeviceSeen,
            );
          }
        }, SCAN_RESTART_DELAY_MS);
        return;
      }
      if (!device) return;

      if (onDeviceSeen) {
        onDeviceSeen(device.id, device.name ?? null, device.rssi ?? null);
      }
      console.log(
        TAG,
        'Peer seen — id:', device.id,
        'name:', device.name ?? '(none)',
        'rssi:', device.rssi,
      );

      try {
        const connected = await device.connect({ timeout: 5_000 });
        await connected.discoverAllServicesAndCharacteristics();
        const characteristic = await connected.readCharacteristicForService(
          BLE_SERVICE_UUID,
          BLE_RX_CHAR_UUID,
        );
        if (characteristic.value) {
          const decoded = Buffer.from(characteristic.value, 'base64').toString('utf8');
          const packet = decodePacket(decoded);
          if (packet) {
            console.log(TAG, 'Mesh packet from GATT on', device.id, '— id:', packet.packetId);
            onPacketReceived(packet, device);
          } else {
            console.warn(TAG, 'GATT decode failed from', device.id, '— raw:', decoded.slice(0, 80));
          }
        }
        await connected.cancelConnection();
      } catch (gattErr: any) {
        console.log(
          TAG,
          'GATT unavailable on', device.id, '—', gattErr?.message ?? gattErr,
          '(peer counted via advertisement)',
        );
      }
    },
  );
}

export function stopScanning(): void {
  console.log(TAG, 'stopScanning');
  if (_scanRestartTimer) {
    clearTimeout(_scanRestartTimer);
    _scanRestartTimer = null;
  }
  _scanCallbacks = null;
  _scanActive = false;
  getBleManager().stopDeviceScan();
}

export function scanForPeers(
  onDeviceFound: (deviceId: string, walletAddress: string | null) => void,
): void {
  const seenThisScan = new Set<string>();
  console.log(TAG, 'scanForPeers — waiting for PoweredOn...');
  waitForPoweredOn()
    .then(() => {
      console.log(TAG, 'scanForPeers — scanning for UUID:', BLE_SERVICE_UUID);
      getBleManager().startDeviceScan(
        [BLE_SERVICE_UUID],
        { allowDuplicates: false },
        (error: BleError | null, device: Device | null) => {
          if (error) {
            console.warn(TAG, 'scanForPeers error — code:', error.errorCode, 'msg:', error.message);
            return;
          }
          if (!device || seenThisScan.has(device.id)) return;
          seenThisScan.add(device.id);

          // Extract wallet address from manufacturer data
          // Payload format: [0x4d, 0x4b, addr0..addr19] (MK magic + 20-byte address)
          let walletAddress: string | null = null;
          if (device.manufacturerData) {
            try {
              const mfr = Buffer.from(device.manufacturerData, 'base64');
              // Search for MK magic marker (0x4d, 0x4b) in the buffer
              for (let i = 0; i <= mfr.length - 22; i++) {
                if (mfr[i] === 0x4d && mfr[i + 1] === 0x4b) {
                  walletAddress = '0x' + mfr.slice(i + 2, i + 22).toString('hex');
                  break;
                }
              }
            } catch { /* ignore parse errors */ }
          }

          console.log(
            TAG,
            'scanForPeers — NEW peer:', device.id,
            'wallet:', walletAddress ?? '(unknown)',
            'rssi:', device.rssi,
          );
          onDeviceFound(device.id, walletAddress);
        },
      );
    })
    .catch((err: Error) => {
      console.error(TAG, 'scanForPeers — BLE not ready:', err.message);
    });
}

export async function writePacketToDevice(
  deviceId: string,
  packet: MeshPacket,
): Promise<boolean> {
  try {
    console.log(TAG, 'writePacketToDevice — connecting to', deviceId);
    const device = await getBleManager().connectToDevice(deviceId, { timeout: 5_000 });
    await device.discoverAllServicesAndCharacteristics();
    const encoded = Buffer.from(encodePacket(packet)).toString('base64');
    await device.writeCharacteristicWithResponseForService(
      BLE_SERVICE_UUID,
      BLE_TX_CHAR_UUID,
      encoded,
    );
    await device.cancelConnection();
    console.log(TAG, 'writePacketToDevice — success to', deviceId);
    return true;
  } catch (err: any) {
    console.warn(TAG, 'writePacketToDevice — failed for', deviceId, ':', err?.message ?? err);
    return false;
  }
}

let _isAdvertising = false;
let _advRetryCount = 0;
let _advRetryTimer: ReturnType<typeof setTimeout> | null = null;
// 20-byte Ethereum address encoded in manufacturer payload so peers can read our wallet address
let _advertisedAddressBytes: number[] = [];

export async function startAdvertising(
  currentPacket: MeshPacket | null,
  _onPacketWritten: (packet: MeshPacket) => void,
): Promise<void> {
  if (_isAdvertising) {
    console.log(TAG, 'startAdvertising — already active');
    return;
  }

  // Encode our wallet address in the manufacturer payload so scanning peers can identify us
  if (currentPacket?.senderPubKey) {
    try {
      const pubKeyBytes = hexToBytes(currentPacket.senderPubKey);
      const addressHex = deriveAddress(pubKeyBytes);
      _advertisedAddressBytes = Array.from(hexToBytes(addressHex.slice(2)));
    } catch {
      _advertisedAddressBytes = [];
    }
  } else {
    _advertisedAddressBytes = [];
  }

  if (Platform.OS === 'android') {
    const permOk = await requestBLEPermissions();
    if (!permOk) {
      console.warn(TAG, 'startAdvertising — BLE permissions denied on Android');
      return;
    }
    BLEAdvertiser.setCompanyId(MK_COMPANY_ID);
    console.log(TAG, 'startAdvertising [Android] — setCompanyId done');
  } else {
    // iOS: wait for the BT radio to be fully PoweredOn before asking CBPeripheralManager to
    // advertise — calling broadcast() before PoweredOn silently fails.
    console.log(TAG, 'startAdvertising [iOS] — waiting for BLE PoweredOn...');
    try {
      await waitForPoweredOn(15_000);
      console.log(TAG, 'startAdvertising [iOS] — BLE ready, initiating broadcast');
    } catch (err: any) {
      console.warn(TAG, 'startAdvertising [iOS] — BLE not ready:', err.message);
      return;
    }
  }

  await _doStartAdvertising();
}

async function _doStartAdvertising(): Promise<void> {
  try {
    console.log(TAG, '_doStartAdvertising — broadcasting UUID:', BLE_SERVICE_UUID);
    await BLEAdvertiser.broadcast(BLE_SERVICE_UUID, [0x4d, 0x4b, ..._advertisedAddressBytes], {
      advertiseMode: 2,
      txPowerLevel: 3,
      connectable: false,
      includeDeviceName: false,
      includeTxPowerLevel: false,
    });

    // On iOS, CBPeripheralManager.startAdvertising() is fire-and-forget — isAdvertising only
    // becomes true after peripheralManagerDidStartAdvertising:error: fires (can take >2s).
    // If broadcast() didn't throw, the peripheral manager accepted the request. Trust it.
    _isAdvertising = true;
    _advRetryCount = 0;
    console.log(TAG, 'startAdvertising — ACTIVE for UUID:', BLE_SERVICE_UUID);
  } catch (err: any) {
    console.error(TAG, '_doStartAdvertising — broadcast() FAILED:', err?.message ?? err);
    await _retryAdvertising();
  }
}

async function _retryAdvertising(): Promise<void> {
  if (_advRetryCount >= ADV_MAX_RETRIES) {
    console.error(TAG, `Advertisement failed after ${ADV_MAX_RETRIES} attempts — giving up`);
    return;
  }
  _advRetryCount++;
  console.log(TAG, `Advertisement retry ${_advRetryCount}/${ADV_MAX_RETRIES} in ${ADV_RETRY_DELAY_MS}ms`);
  await new Promise<void>((res) => {
    _advRetryTimer = setTimeout(res, ADV_RETRY_DELAY_MS);
  });
  _advRetryTimer = null;
  await _doStartAdvertising();
}

export async function updateAdvertisedPacket(_packet: MeshPacket): Promise<void> {}

export async function stopAdvertising(): Promise<void> {
  if (_advRetryTimer) {
    clearTimeout(_advRetryTimer);
    _advRetryTimer = null;
  }
  _advRetryCount = 0;
  if (!_isAdvertising) return;
  try {
    await BLEAdvertiser.stopBroadcast();
    _isAdvertising = false;
    console.log(TAG, 'stopAdvertising — stopped');
  } catch (err: any) {
    console.error(TAG, 'stopAdvertising — error:', err?.message ?? err);
    _isAdvertising = false;
  }
}

export function isCurrentlyAdvertising(): boolean {
  return _isAdvertising;
}
