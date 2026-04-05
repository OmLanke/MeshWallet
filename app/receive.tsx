import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Switch, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useWalletStore } from '../src/store/walletStore';
import { startScanning, stopScanning } from '../src/ble/BLEManager';
import { decodePacket } from '../src/ble/PacketCodec';
import { useBump } from '../src/hooks/useBump';

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const ORANGE = '#F59E0B';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';
const GREEN = '#10B981';

export default function ReceiveScreen() {
  const router = useRouter();
  const { address, publicKey } = useWalletStore();
  const [bumping, setBumping] = useState(false);
  const [incomingAmount, setIncomingAmount] = useState<string | null>(null);

  useBump(() => {
    if (!bumping) return;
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
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ BACK</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerIcon}>((•))</Text>
          <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
        </View>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.statusLabel}>STATUS: RECEIVE MODE</Text>
        <Text style={styles.pageTitle}>RECEIVE</Text>

        {/* Address card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>WALLET ADDRESS</Text>
          <Text style={styles.addressText}>{address ?? '—'}</Text>
          {/* QR placeholder */}
          <View style={styles.qrBox}>
            <Text style={styles.qrText}>▒▒▒▒▒▒▒▒▒▒▒{'\n'}▒ QR CODE ▒{'\n'}▒▒▒▒▒▒▒▒▒▒▒</Text>
            <Text style={styles.qrNote}>Install expo-barcode-scanner for QR render</Text>
          </View>
        </View>

        {/* Bump receive toggle */}
        <View style={styles.card}>
          <View style={styles.bumpRow}>
            <View style={styles.bumpIconBox}>
              <Text style={styles.bumpIconText}>📳</Text>
            </View>
            <View style={styles.bumpInfo}>
              <Text style={styles.bumpTitle}>Bump Receive</Text>
              <Text style={styles.bumpDesc}>
                Activates BLE peripheral mode and bump detection for incoming packets.
              </Text>
            </View>
            <Switch
              value={bumping}
              onValueChange={toggleBumping}
              trackColor={{ false: BORDER, true: BLUE }}
              thumbColor={TEXT}
            />
          </View>

          {bumping && (
            <View style={styles.scanningBox}>
              <View style={styles.scanningDot} />
              <View>
                <Text style={styles.scanningTitle}>LISTENING FOR BUMP</Text>
                <Text style={styles.scanningDesc}>BLE peripheral advertising • Bump detection active</Text>
              </View>
            </View>
          )}
        </View>

        {/* Incoming notification */}
        {incomingAmount && (
          <View style={styles.incomingCard}>
            <Text style={styles.incomingIcon}>⚡</Text>
            <View>
              <Text style={styles.incomingTitle}>PAYMENT INCOMING</Text>
              <Text style={styles.incomingDesc}>{incomingAmount}</Text>
            </View>
          </View>
        )}

        {/* Encryption badge */}
        <View style={styles.encBadge}>
          <Text style={styles.encText}>🛡  AES-256-GCM  •  END-TO-END ENCRYPTED</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  backBtn: { width: 60 },
  backBtnText: { color: BLUE, fontSize: 15, fontWeight: '600' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerIcon: { color: BLUE, fontSize: 14, fontWeight: '700' },
  headerTitle: { color: TEXT, fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 30 },
  statusLabel: { color: BLUE, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  pageTitle: { color: TEXT, fontSize: 30, fontWeight: '900', letterSpacing: 1, marginBottom: 20 },
  card: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER, padding: 16, marginBottom: 14,
  },
  cardLabel: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10 },
  addressText: { color: TEXT2, fontSize: 11, lineHeight: 18, marginBottom: 16 },
  qrBox: {
    backgroundColor: CARD2, borderRadius: 10, borderWidth: 1, borderColor: BORDER,
    padding: 20, alignItems: 'center', gap: 10,
  },
  qrText: { color: TEXT3, fontSize: 13, textAlign: 'center', lineHeight: 20, fontFamily: 'monospace' },
  qrNote: { color: TEXT3, fontSize: 10, textAlign: 'center' },
  bumpRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bumpIconBox: {
    width: 44, height: 44, backgroundColor: CARD2, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  bumpIconText: { fontSize: 22 },
  bumpInfo: { flex: 1 },
  bumpTitle: { color: TEXT, fontSize: 14, fontWeight: '700', marginBottom: 3 },
  bumpDesc: { color: TEXT3, fontSize: 11, lineHeight: 16 },
  scanningBox: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#0D1A2E', borderRadius: 8,
    borderWidth: 1, borderColor: BLUE, padding: 12, marginTop: 14,
  },
  scanningDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: BLUE },
  scanningTitle: { color: BLUE, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  scanningDesc: { color: TEXT2, fontSize: 10 },
  incomingCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#0D2B20', borderRadius: 12,
    borderWidth: 1, borderColor: GREEN, padding: 16, marginBottom: 14,
  },
  incomingIcon: { fontSize: 26 },
  incomingTitle: { color: GREEN, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  incomingDesc: { color: TEXT2, fontSize: 12 },
  encBadge: {
    backgroundColor: CARD2, borderRadius: 10, borderWidth: 1, borderColor: BORDER,
    padding: 12, alignItems: 'center',
  },
  encText: { color: TEXT3, fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },
});
