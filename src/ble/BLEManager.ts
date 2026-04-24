import { BleManager, Device, BleError } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid } from 'react-native';
import {
  BLE_SERVICE_UUID,
  BLE_TX_CHAR_UUID,
  BLE_RX_CHAR_UUID,
} from '../../constants/ble';
import { decodePacket, encodePacket, MeshPacket } from './PacketCodec';
import { Buffer } from 'buffer';

export const bleManager = new BleManager();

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

  return Object.values(results).every((r) => r === PermissionsAndroid.RESULTS.GRANTED);
}

// ─── Central: Scanning ───────────────────────────────────────────────────────

export function startScanning(
  onPacketReceived: (packet: MeshPacket, device: Device) => void,
): void {
  bleManager.startDeviceScan(
    [BLE_SERVICE_UUID],
    { allowDuplicates: true },
    async (error: BleError | null, device: Device | null) => {
      if (error || !device) return;

      try {
        const connected = await device.connect({ timeout: 5000 });
        await connected.discoverAllServicesAndCharacteristics();

        const characteristic = await connected.readCharacteristicForService(
          BLE_SERVICE_UUID,
          BLE_RX_CHAR_UUID,
        );

        if (characteristic.value) {
          const decoded = Buffer.from(characteristic.value, 'base64').toString('utf8');
          const packet = decodePacket(decoded);
          if (packet) onPacketReceived(packet, device);
        }

        await connected.cancelConnection();
      } catch {
        // BLE errors are expected — silently continue
      }
    },
  );
}

export function stopScanning(): void {
  bleManager.stopDeviceScan();
}

export async function writePacketToDevice(
  deviceId: string,
  packet: MeshPacket,
): Promise<boolean> {
  try {
    const device = await bleManager.connectToDevice(deviceId, { timeout: 5000 });
    await device.discoverAllServicesAndCharacteristics();

    const encoded = Buffer.from(encodePacket(packet)).toString('base64');

    await device.writeCharacteristicWithResponseForService(
      BLE_SERVICE_UUID,
      BLE_TX_CHAR_UUID,
      encoded,
    );

    await device.cancelConnection();
    return true;
  } catch {
    return false;
  }
}

// ─── Peripheral: Advertising & GATT Server ───────────────────────────────────

let peripheralPacketBuffer: MeshPacket | null = null;
let onPacketWrittenCallback: ((packet: MeshPacket) => void) | null = null;
let isAdvertising = false;

export async function startAdvertising(
  currentPacket: MeshPacket | null,
  onPacketWritten: (packet: MeshPacket) => void,
): Promise<void> {
  if (isAdvertising) return;
  peripheralPacketBuffer = currentPacket;
  onPacketWrittenCallback = onPacketWritten;

  try {
    await (bleManager as any).addService({
      uuid: BLE_SERVICE_UUID,
      characteristics: [
        {
          uuid: BLE_RX_CHAR_UUID,
          properties: { read: true, notify: true },
          permissions: { readable: true },
        },
        {
          uuid: BLE_TX_CHAR_UUID,
          properties: { write: true, writeWithoutResponse: true },
          permissions: { writeable: true },
        },
      ],
    });

    (bleManager as any).onCharacteristicWriteRequest(
      BLE_TX_CHAR_UUID,
      (request: { value: string; requestId: string }) => {
        try {
          const raw = Buffer.from(request.value, 'base64').toString('utf8');
          const packet = decodePacket(raw);
          if (packet && onPacketWrittenCallback) onPacketWrittenCallback(packet);
        } catch {
          // Malformed write — ignore
        }
      },
    );

    await (bleManager as any).startAdvertising({
      serviceUUIDs: [BLE_SERVICE_UUID],
      localName: 'MeinKampf',
      isConnectable: true,
    });

    isAdvertising = true;

    if (peripheralPacketBuffer) await updateAdvertisedPacket(peripheralPacketBuffer);
  } catch {
    isAdvertising = false;
  }
}

export async function updateAdvertisedPacket(packet: MeshPacket): Promise<void> {
  peripheralPacketBuffer = packet;
  try {
    const encoded = Buffer.from(encodePacket(packet)).toString('base64');
    await (bleManager as any).updateCharacteristicValue(
      BLE_SERVICE_UUID,
      BLE_RX_CHAR_UUID,
      encoded,
    );
  } catch {
    // Non-fatal
  }
}

export async function stopAdvertising(): Promise<void> {
  if (!isAdvertising) return;
  try {
    await (bleManager as any).stopAdvertising();
    await (bleManager as any).removeService(BLE_SERVICE_UUID);
  } catch {
    // Non-fatal
  }
  isAdvertising = false;
  peripheralPacketBuffer = null;
  onPacketWrittenCallback = null;
}

export function isCurrentlyAdvertising(): boolean {
  return isAdvertising;
}
