import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../src/constants/colors';
import { PulsingDot } from '../src/components/PulsingDot';
import { useWalletStore } from '../src/store/walletStore';
import { startPeerDiscovery, stopPairingMode } from '../src/ble/PairingService';

const PLACEHOLDER_ADDRESS = '0x0000000000000000000000000000000000000000';

export default function ReceiveScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [bleActive, setBleActive] = useState(false);
  const [peerFound, setPeerFound] = useState<string | null>(null);
  const { address } = useWalletStore();
  const walletAddress = address ?? PLACEHOLDER_ADDRESS;
  const activeRef = useRef(false);

  useEffect(() => {
    if (!bleActive) {
      stopPairingMode();
      activeRef.current = false;
      setPeerFound(null);
      return;
    }
    activeRef.current = true;
    console.log('[ReceiveScreen] BLE RECEIVE enabled — starting BLE scan');
    startPeerDiscovery((deviceId, walletAddress) => {
      if (!activeRef.current) return;
      const display = walletAddress ?? deviceId;
      console.log('[ReceiveScreen] Sender found via BLE:', deviceId, 'wallet:', walletAddress);
      setPeerFound(display);
    }, {
      windowMs: 120_000,
      stopOnFirst: false,
    }).catch((err) => {
      console.warn('[ReceiveScreen] startPeerDiscovery error:', err?.message ?? err);
    });
  }, [bleActive]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      activeRef.current = false;
      stopPairingMode();
    };
  }, []);

  const handleShare = async () => {
    try {
      await Share.share({ message: walletAddress });
    } catch {}
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>RECEIVE ASSETS</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* QR Card */}
        <View style={styles.qrCard}>
          <View style={styles.qrCardBg} />
          <Text style={styles.walletLabel}>WALLET ADDRESS</Text>

          <View style={styles.qrWrapper}>
            <View style={styles.qrGlow} />
            <View style={styles.qrBox}>
              <QRCode
                value={walletAddress}
                size={160}
                color="#000000"
                backgroundColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.addrBox}>
            <Text style={styles.addrText} selectable numberOfLines={2}>
              {walletAddress}
            </Text>
          </View>

          <TouchableOpacity activeOpacity={0.85} onPress={handleShare} style={styles.shareBtn}>
            <LinearGradient
              colors={[Colors.primary, Colors.primaryContainer]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.shareGradient}
            >
              <Ionicons name="share-outline" size={18} color={Colors.onPrimary} />
              <Text style={styles.shareText}>SHARE ADDRESS</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* BLE Receive Card */}
        <View style={styles.bumpCard}>
          <View style={styles.bumpTop}>
            <View style={styles.bumpInfo}>
              <Text style={styles.bumpTitle}>BLE RECEIVE</Text>
              <Text style={styles.bumpDesc}>
                Activates BLE listener to discover nearby senders
              </Text>
            </View>
            <Switch
              value={bleActive}
              onValueChange={setBleActive}
              trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primaryContainer }}
              thumbColor={bleActive ? Colors.onPrimary : Colors.onSurfaceVariant}
            />
          </View>

          {bleActive && (
            <View style={styles.listeningBanner}>
              <View style={styles.listeningLeft}>
                <PulsingDot color={peerFound ? Colors.primary : Colors.secondary} size={10} />
                <Text style={[styles.listeningText, peerFound ? { color: Colors.primary } : {}]}>
                  {peerFound ? `${peerFound.slice(0, 10)}... IS TRYING TO SEND` : 'SCANNING FOR BLE SENDERS'}
                </Text>
              </View>
              <MaterialCommunityIcons name="access-point" size={16} color={peerFound ? Colors.primary : Colors.secondary} />
            </View>
          )}
        </View>

        {/* Security label */}
        <View style={styles.securityRow}>
          <Ionicons name="lock-closed" size={12} color={Colors.onSurfaceVariant} />
          <Text style={styles.securityText}>AES-256-GCM • END-TO-END ENCRYPTED</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 1, fontFamily: 'SpaceGrotesk_700Bold' },
  scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  qrCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, padding: 24, alignItems: 'center', gap: 18, overflow: 'hidden' },
  qrCardBg: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.primaryContainer, opacity: 0.03 },
  walletLabel: { fontSize: 9, color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  qrWrapper: { alignItems: 'center', justifyContent: 'center', padding: 4 },
  qrGlow: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.primaryContainer, opacity: 0.12, borderRadius: 16 },
  qrBox: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 24, elevation: 8 },
  addrBox: { backgroundColor: Colors.surface, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: Colors.white15, width: '100%' },
  addrText: { fontSize: 11, color: Colors.primaryContainer, letterSpacing: 0.5, textAlign: 'center', fontFamily: 'SpaceGrotesk_500Medium' },
  shareBtn: { width: '100%', borderRadius: 12, overflow: 'hidden' },
  shareGradient: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  shareText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  bumpCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, overflow: 'hidden' },
  bumpTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: 20, gap: 16 },
  bumpInfo: { flex: 1, gap: 6 },
  bumpTitle: { fontSize: 16, fontWeight: '700', color: Colors.onSurface, letterSpacing: 0.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  bumpDesc: { fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  listeningBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: 'rgba(71,32,202,0.15)', borderTopWidth: 1, borderTopColor: Colors.white5 },
  listeningLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  listeningText: { fontSize: 11, fontWeight: '700', color: Colors.secondary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  securityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: 0.4 },
  securityText: { fontSize: 9, color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_400Regular' },
});
