import { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Switch, ScrollView, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { useWalletStore } from '../src/store/walletStore';
import { startScanning, stopScanning, startAdvertising, stopAdvertising } from '../src/ble/BLEManager';
import { useBump } from '../src/hooks/useBump';
import { Colors, Fonts, Radius, Spacing } from '../constants/design';

export default function ReceiveScreen() {
  const router = useRouter();
  const { address, publicKey } = useWalletStore();
  const [bumping, setBumping] = useState(false);
  const [incomingMsg, setIncomingMsg] = useState<string | null>(null);

  // When bump is detected, start BLE Central scan to receive packet
  useBump(useCallback(() => {
    if (!bumping) return;
    startScanning((packet) => {
      if (packet.recipientPubKey === publicKey) {
        stopScanning();
        setIncomingMsg('Payment incoming — queued for broadcast');
      }
    });
  }, [bumping, publicKey]), bumping);

  async function toggleBumping(val: boolean) {
    setBumping(val);
    if (val) {
      // Start BLE Peripheral so senders can discover us
      await startAdvertising(null, () => {
        // Packets written by sender are handled by MeshRouter via useMesh
      });
    } else {
      await stopAdvertising();
      stopScanning();
      setIncomingMsg(null);
    }
  }

  async function handleShare() {
    if (!address) return;
    try {
      await Share.share({ message: address });
    } catch {
      // user cancelled
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={20} color={Colors.blueLight} />
          <Text style={styles.backBtnText}>BACK</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerSignal}>((•))</Text>
          <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
        </View>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.overlineLabel}>STATUS: RECEIVE MODE</Text>
        <Text style={styles.pageTitle}>RECEIVE</Text>

        {/* Address + QR card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>WALLET ADDRESS</Text>

          {/* QR Code */}
          <View style={styles.qrWrapper}>
            {address ? (
              <View style={styles.qrBox}>
                <QRCode
                  value={address}
                  size={180}
                  color={Colors.textPrimary}
                  backgroundColor={Colors.card2}
                />
              </View>
            ) : (
              <View style={[styles.qrBox, styles.qrPlaceholder]}>
                <Ionicons name="qr-code" size={60} color={Colors.textTertiary} />
                <Text style={styles.qrPlaceholderText}>Generating address…</Text>
              </View>
            )}
          </View>

          {/* Full address */}
          <View style={styles.addressBox}>
            <Text style={styles.addressText} selectable>{address ?? '—'}</Text>
          </View>

          {/* Share button */}
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Ionicons name="share-outline" size={16} color={Colors.blueLight} />
            <Text style={styles.shareBtnText}>SHARE ADDRESS</Text>
          </TouchableOpacity>
        </View>

        {/* Bump Receive toggle */}
        <View style={styles.card}>
          <View style={styles.bumpRow}>
            <View style={styles.bumpIconBox}>
              <Ionicons name="phone-landscape" size={22} color={Colors.orange} />
            </View>
            <View style={styles.bumpInfo}>
              <Text style={styles.bumpTitle}>Bump Receive</Text>
              <Text style={styles.bumpDesc}>
                Activates BLE peripheral + bump detection for incoming packets.
              </Text>
            </View>
            <Switch
              value={bumping}
              onValueChange={toggleBumping}
              trackColor={{ false: Colors.card3, true: Colors.blue }}
              thumbColor={Colors.textPrimary}
            />
          </View>

          {bumping && (
            <View style={styles.listeningBanner}>
              <View style={styles.listeningDot} />
              <View>
                <Text style={styles.listeningTitle}>LISTENING FOR BUMP</Text>
                <Text style={styles.listeningDesc}>BLE peripheral advertising • Bump detection active</Text>
              </View>
            </View>
          )}
        </View>

        {/* Incoming notification */}
        {incomingMsg && (
          <View style={styles.incomingCard}>
            <View style={styles.incomingIconBox}>
              <Ionicons name="flash" size={22} color={Colors.green} />
            </View>
            <View>
              <Text style={styles.incomingTitle}>PAYMENT INCOMING</Text>
              <Text style={styles.incomingDesc}>{incomingMsg}</Text>
            </View>
          </View>
        )}

        {/* Encryption badge */}
        <View style={styles.encBadge}>
          <Ionicons name="shield-checkmark" size={13} color={Colors.textTertiary} />
          <Text style={styles.encText}>AES-256-GCM  •  END-TO-END ENCRYPTED</Text>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: 12,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, width: 70 },
  backBtnText: { ...Fonts.labelMd, color: Colors.blueLight },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerSignal: { color: Colors.blueLight, ...Fonts.labelMd },
  headerTitle: { color: Colors.textPrimary, ...Fonts.headlineSm, letterSpacing: 1.5 },

  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 30 },

  overlineLabel: { ...Fonts.labelMd, color: Colors.blueLight, marginBottom: 6 },
  pageTitle: {
    color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 30, letterSpacing: 0.5, marginBottom: 20,
  },

  card: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 16, marginBottom: 14,
  },
  cardLabel: { ...Fonts.labelMd, color: Colors.textTertiary, marginBottom: 12 },

  qrWrapper: { alignItems: 'center', marginBottom: 16 },
  qrBox: {
    backgroundColor: Colors.card2, borderRadius: Radius.md,
    padding: 16,
  },
  qrPlaceholder: {
    width: 212, height: 212, alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  qrPlaceholderText: { ...Fonts.bodyMd, color: Colors.textTertiary },

  addressBox: {
    backgroundColor: Colors.card2, borderRadius: Radius.sm, padding: 12, marginBottom: 12,
  },
  addressText: {
    ...Fonts.mono, color: Colors.textSecondary,
    lineHeight: 18, textAlign: 'center',
  },

  shareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 12, backgroundColor: Colors.blueFill,
    borderRadius: Radius.md,
  },
  shareBtnText: { ...Fonts.labelMd, color: Colors.blueLight },

  bumpRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bumpIconBox: {
    width: 44, height: 44, backgroundColor: Colors.orangeFill,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
  },
  bumpInfo: { flex: 1 },
  bumpTitle: { color: Colors.textPrimary, ...Fonts.titleLg, marginBottom: 3 },
  bumpDesc: { ...Fonts.bodySm, color: Colors.textTertiary, lineHeight: 16 },

  listeningBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.blueFill, borderRadius: Radius.sm,
    padding: 12, marginTop: 14,
  },
  listeningDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.blueLight },
  listeningTitle: { ...Fonts.labelMd, color: Colors.blueLight, marginBottom: 2 },
  listeningDesc: { ...Fonts.labelSm, color: Colors.textSecondary },

  incomingCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.greenFill, borderRadius: Radius.lg, padding: 16, marginBottom: 14,
  },
  incomingIconBox: {
    width: 44, height: 44, backgroundColor: Colors.card2,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
  },
  incomingTitle: { ...Fonts.labelMd, color: Colors.green, marginBottom: 4 },
  incomingDesc: { ...Fonts.bodyMd, color: Colors.textSecondary },

  encBadge: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.card, borderRadius: Radius.md, padding: 12,
  },
  encText: { ...Fonts.labelSm, color: Colors.textTertiary },
});
