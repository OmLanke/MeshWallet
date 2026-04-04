import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useWalletStore } from '../src/store/walletStore';
import { startScanning, stopScanning } from '../src/ble/BLEManager';
import { decodePacket } from '../src/ble/PacketCodec';
import { useBump } from '../src/hooks/useBump';

export default function ReceiveScreen() {
  const router = useRouter();
  const { address, publicKey } = useWalletStore();
  const [bumping, setBumping] = useState(false);
  const [incomingAmount, setIncomingAmount] = useState<string | null>(null);

  useBump(() => {
    if (!bumping) return;
    // On bump when receive mode active: start scan for incoming packets
    startScanning((packet) => {
      if (packet.recipientPubKey === publicKey) {
        stopScanning();
        setIncomingAmount('Payment incoming — queued for broadcast');
      }
    });
  }, bumping);

  function toggleBumping(val: boolean) {
    setBumping(val);
    if (!val) {
      stopScanning();
      setIncomingAmount(null);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backBtn}>← BACK</Text>
        </TouchableOpacity>
        <Text style={styles.title}>RECEIVE</Text>
      </View>

      <View style={styles.qrBox}>
        <Text style={styles.qrLabel}>WALLET ADDRESS</Text>
        <Text style={styles.addressFull}>{address ?? '—'}</Text>
        <View style={styles.qrPlaceholder}>
          <Text style={styles.qrPlaceholderText}>QR CODE</Text>
          <Text style={styles.qrPlaceholderSub}>(install expo-barcode-scanner for QR rendering)</Text>
        </View>
      </View>

      <View style={styles.bumpToggleRow}>
        <View style={styles.bumpToggleInfo}>
          <Text style={styles.bumpToggleTitle}>Enable Bump Receive</Text>
          <Text style={styles.bumpToggleSub}>
            Activates BLE peripheral mode and bump detection for incoming packets.
          </Text>
        </View>
        <Switch
          value={bumping}
          onValueChange={toggleBumping}
          trackColor={{ false: '#222', true: '#00FF41' }}
          thumbColor={bumping ? '#000' : '#007A1F'}
        />
      </View>

      {bumping && (
        <View style={styles.statusBox}>
          <Text style={styles.statusLine}>{`> BUMP_DETECT_DAEMON: ONLINE`}</Text>
          <Text style={styles.statusLine}>{`> BLE_PERIPHERAL: ADVERTISING`}</Text>
          <Text style={styles.statusLine}>{`> WAITING FOR KINETIC_TRIGGER_`}</Text>
        </View>
      )}

      {incomingAmount && (
        <View style={styles.incomingBox}>
          <Text style={styles.incomingText}>⚡ {incomingAmount}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20, gap: 20 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12 },
  title: { color: '#00FF41', fontFamily: 'monospace', fontSize: 14, fontWeight: '700', letterSpacing: 2 },
  qrBox: { borderWidth: 1, borderColor: '#00FF41', padding: 20, gap: 10, alignItems: 'center' },
  qrLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6 },
  addressFull: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, textAlign: 'center' },
  qrPlaceholder: {
    width: 180, height: 180, borderWidth: 1, borderColor: '#007A1F',
    justifyContent: 'center', alignItems: 'center', marginTop: 10, gap: 8,
  },
  qrPlaceholderText: { color: '#007A1F', fontFamily: 'monospace', fontSize: 14 },
  qrPlaceholderSub: { color: '#007A1F', fontFamily: 'monospace', fontSize: 9, textAlign: 'center', padding: 8 },
  bumpToggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: '#007A1F', padding: 16,
  },
  bumpToggleInfo: { flex: 1 },
  bumpToggleTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 13, fontWeight: '700' },
  bumpToggleSub: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6, marginTop: 4 },
  statusBox: { borderWidth: 1, borderColor: '#007A1F', padding: 14, gap: 4 },
  statusLine: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11 },
  incomingBox: { borderWidth: 1, borderColor: '#00FF41', padding: 16, backgroundColor: '#001A00' },
  incomingText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
