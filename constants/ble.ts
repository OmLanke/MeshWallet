// Fully custom 128-bit UUIDs — not in the Bluetooth SIG base UUID namespace
// (avoids 16-bit vs 128-bit ambiguity that breaks service-UUID scan filters on MIUI/Android)
export const BLE_SERVICE_UUID  = 'A1B2C3D4-E5F6-7890-ABCD-EF0123456789';
export const BLE_TX_CHAR_UUID  = 'A1B2C3D4-E5F6-7890-ABCD-EF012345678A';
export const BLE_RX_CHAR_UUID  = 'A1B2C3D4-E5F6-7890-ABCD-EF012345678B';
export const BLE_ACK_CHAR_UUID = 'A1B2C3D4-E5F6-7890-ABCD-EF012345678C';

export const MESH_DEFAULT_TTL = 12;
export const BUMP_SPIKE_THRESHOLD = 2.5;
export const BUMP_PAIRING_WINDOW_MS = 800;
export const PAIRING_NONCE_WINDOW_S = 1;
export const MAX_PACKET_SIZE_BYTES = 512;
export const RELAY_BUFFER_MAX = 50;
