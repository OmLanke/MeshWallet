import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';
import { useWallet } from '../../src/context/WalletContext';

const ACTIVITY = [
  { id: '1', type: 'out', label: 'Broadcast Signal Sent', sub: 'Node ID: MK-992-X', value: '+0.002 ETH', valueColor: Colors.onSurface },
  { id: '2', type: 'in', label: 'Inbound Peer Handshake', sub: 'Node ID: AN-012-Y', value: 'Verified', valueColor: Colors.onSurfaceVariant },
];

export default function WalletScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const [sheetVisible, setSheetVisible] = useState(false);
  const { balance, displayAddress, isConnected, isWrongNetwork, connect } = useWallet();

  return (
    <View style={styles.root}>
      <Header showOfflineBadge rightSlot={
        <TouchableOpacity style={styles.bellBtn}>
          <Ionicons name="notifications-outline" size={22} color={Colors.onSurfaceVariant} />
        </TouchableOpacity>
      } />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Wrong network banner */}
        {isWrongNetwork && (
          <View style={styles.wrongNetBanner}>
            <Ionicons name="warning-outline" size={14} color={Colors.tertiary} />
            <Text style={styles.wrongNetText}>Switch to Sepolia in your wallet</Text>
          </View>
        )}

        {/* Balance */}
        <View style={styles.balanceSection}>
          <Text style={styles.balanceLabel}>TOTAL SECURED ASSETS</Text>
          <Text style={styles.balance}>{balance}</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceCurrency}>ETH</Text>
            {displayAddress ? (
              <Text style={styles.balanceAddr}>{displayAddress}</Text>
            ) : (
              <TouchableOpacity onPress={connect}>
                <Text style={styles.connectHint}>Connect wallet</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* BUMP + stats */}
        <GhostCard variant="lowest" style={styles.bumpCard}>
          <View style={styles.bumpInner}>
            <View style={styles.bumpTitleBlock}>
              <Text style={styles.bumpTitle}>Send or Bump</Text>
              <Text style={styles.bumpSubtitle}>Tap to choose — proximity bump or manual transfer</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setSheetVisible(true)}
              style={styles.bumpBtnWrapper}
            >
              <View style={styles.bumpGlow} />
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bumpBtn}
              >
                <MaterialCommunityIcons name="transfer" size={48} color={Colors.onPrimary} />
                <Text style={styles.bumpBtnText}>TRANSFER</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.statsRow}>
              {[
                { label: 'PEERS', value: '14' },
                { label: 'LATENCY', value: '12ms' },
                { label: 'ENTROPY', value: '99.2%' },
              ].map((s) => (
                <View key={s.label} style={styles.statItem}>
                  <Text style={styles.statLabel}>{s.label}</Text>
                  <Text style={styles.statValue}>{s.value}</Text>
                </View>
              ))}
            </View>
          </View>
        </GhostCard>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/receive')}
          style={styles.receiveBtn}
        >
          <Ionicons name="arrow-down" size={20} color={Colors.primaryContainer} />
          <Text style={[styles.actionBtnText, { color: Colors.primaryContainer }]}>RECEIVE</Text>
        </TouchableOpacity>

        {/* Transfer bottom sheet */}
        <Modal
          visible={sheetVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setSheetVisible(false)}
        >
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setSheetVisible(false)}
          />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Transfer Mode</Text>
            <Text style={styles.sheetSub}>Choose how you want to send ETH</Text>

            <View style={styles.sheetOptions}>
              {/* BUMP option */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setSheetVisible(false); router.push({ pathname: '/send', params: { mode: 'bump' } }); }}
                style={styles.sheetOption}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.primaryContainer]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={styles.sheetOptionIconBg}
                >
                  <MaterialCommunityIcons name="lightning-bolt" size={28} color={Colors.onPrimary} />
                </LinearGradient>
                <Text style={styles.sheetOptionLabel}>BUMP</Text>
                <Text style={styles.sheetOptionDesc}>Proximity transfer{'\n'}via BLE handshake</Text>
              </TouchableOpacity>

              <View style={styles.sheetDivider} />

              {/* SEND option */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setSheetVisible(false); router.push('/send'); }}
                style={styles.sheetOption}
              >
                <View style={styles.sheetOptionIconBgGhost}>
                  <Ionicons name="arrow-up" size={28} color={Colors.primaryContainer} />
                </View>
                <Text style={styles.sheetOptionLabel}>SEND</Text>
                <Text style={styles.sheetOptionDesc}>Manual transfer{'\n'}enter amount first</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setSheetVisible(false)} style={styles.sheetCancel}>
              <Text style={styles.sheetCancelText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </Modal>
        {/* Mesh Integrity */}
        <GhostCard style={styles.meshCard}>
          <View style={styles.meshInner}>
            <View style={styles.meshTop}>
              <View style={styles.meshIconBg}>
                <MaterialCommunityIcons name="hub" size={22} color={Colors.primary} />
              </View>
              <View style={styles.meshBadge}>
                <Text style={styles.meshBadgeText}>NODE STATUS</Text>
              </View>
            </View>
            <Text style={styles.meshTitle}>Mesh Integrity</Text>
            <Text style={styles.meshDesc}>
              System is running on localized P2P mesh architecture. Global uplink suppressed for
              maximum stealth.
            </Text>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Sync Progress</Text>
              <Text style={styles.progressValue}>100%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={styles.progressFill} />
            </View>
          </View>
        </GhostCard>

        {/* Info tiles */}
        <View style={styles.tileRow}>
          {[
            { icon: 'wallet-outline', label: 'VAULT ALPHA', value: '12.441 ETH' },
            { icon: 'shield-checkmark-outline', label: 'ENCRYPTION', value: 'AES-GCM 256' },
            { icon: 'time-outline', label: 'LAST PULSE', value: '2m ago' },
          ].map((tile) => (
            <GhostCard key={tile.label} variant="low" style={styles.tile}>
              <View style={styles.tileInner}>
                <View style={styles.tileIconBg}>
                  <Ionicons name={tile.icon as any} size={20} color={Colors.onSurfaceVariant} />
                </View>
                <Text style={styles.tileLabel}>{tile.label}</Text>
                <Text style={styles.tileValue}>{tile.value}</Text>
              </View>
            </GhostCard>
          ))}
        </View>

        {/* Network Activity */}
        <GhostCard variant="low" style={styles.activityCard}>
          <View style={styles.activityHeader}>
            <Text style={styles.activityTitle}>Network Activity</Text>
            <Text style={styles.activityExport}>Export Log</Text>
          </View>
          {ACTIVITY.map((item) => (
            <View key={item.id} style={styles.activityRow}>
              <View style={[styles.activityIcon, { backgroundColor: item.type === 'out' ? 'rgba(113,255,232,0.10)' : 'rgba(201,191,255,0.10)' }]}>
                <Ionicons
                  name={item.type === 'out' ? 'arrow-up-outline' : 'arrow-down-outline'}
                  size={16}
                  color={item.type === 'out' ? Colors.primary : Colors.secondary}
                />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityLabel}>{item.label}</Text>
                <Text style={styles.activitySub}>{item.sub}</Text>
              </View>
              <Text style={[styles.activityValue, { color: item.valueColor }]}>{item.value}</Text>
            </View>
          ))}
        </GhostCard>

        {/* Send / Receive */}

      </ScrollView>

      <BottomNav activeTab="wallet" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 20, gap: 16 },
  bellBtn: {
    width: 40, height: 40, borderRadius: 9999,
    borderWidth: 1, borderColor: Colors.white15,
    alignItems: 'center', justifyContent: 'center',
  },
  wrongNetBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(249,188,72,0.1)', borderWidth: 1,
    borderColor: 'rgba(249,188,72,0.25)', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  wrongNetText: { fontSize: 12, color: Colors.tertiary, fontFamily: 'Inter_500Medium', flex: 1 },
  balanceSection: { alignItems: 'center', paddingVertical: 8, gap: 4 },
  balanceLabel: {
    fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 2.5,
    textTransform: 'uppercase', fontFamily: 'Inter_500Medium',
  },
  balance: {
    fontSize: 60, fontWeight: '700', color: Colors.primaryContainer,
    letterSpacing: -2, fontFamily: 'SpaceGrotesk_700Bold',
    textShadowColor: 'rgba(0,229,204,0.15)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12,
  },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balanceCurrency: { fontSize: 18, fontWeight: '500', color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium' },
  balanceAddr: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium', opacity: 0.7 },
  connectHint: { fontSize: 12, color: Colors.primaryContainer, fontFamily: 'Inter_500Medium', textDecorationLine: 'underline' },
  bumpCard: { overflow: 'visible' },
  bumpInner: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20, gap: 24 },
  bumpTitleBlock: { alignItems: 'center', gap: 6 },
  bumpTitle: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  bumpSubtitle: { fontSize: 12, color: Colors.onSurfaceVariant, textAlign: 'center', fontFamily: 'Inter_400Regular' },
  bumpBtnWrapper: { width: 180, height: 180, borderRadius: 9999 },
  bumpGlow: {
    ...StyleSheet.absoluteFillObject, borderRadius: 9999,
    backgroundColor: Colors.primaryContainer, opacity: 0.15,
    transform: [{ scale: 1.15 }],
  },
  bumpBtn: {
    width: 180, height: 180, borderRadius: 9999,
    alignItems: 'center', justifyContent: 'center', gap: 4,
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.35, shadowRadius: 30, elevation: 12,
  },
  bumpBtnText: { fontSize: 22, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 2, fontFamily: 'SpaceGrotesk_700Bold' },
  statsRow: { flexDirection: 'row', gap: 40 },
  statItem: { alignItems: 'center', gap: 4 },
  statLabel: { fontSize: 9, color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  statValue: { fontSize: 18, fontWeight: '700', color: Colors.primaryContainer, fontFamily: 'SpaceGrotesk_700Bold' },
  meshCard: {},
  meshInner: { padding: 20, gap: 10 },
  meshTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meshIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(113,255,232,0.10)', alignItems: 'center', justifyContent: 'center' },
  meshBadge: { backgroundColor: Colors.surfaceContainerHighest, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: Colors.white15 },
  meshBadgeText: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  meshTitle: { fontSize: 18, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  meshDesc: { fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  progressLabel: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  progressValue: { fontSize: 11, color: Colors.primaryContainer, fontFamily: 'Inter_500Medium' },
  progressTrack: { height: 3, backgroundColor: Colors.surfaceContainerHighest, borderRadius: 9999, overflow: 'hidden' },
  progressFill: { width: '100%', height: '100%', backgroundColor: Colors.primaryContainer },
  tileRow: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1 },
  tileInner: { padding: 14, gap: 6 },
  tileIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.surfaceContainerHighest, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 8, color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  tileValue: { fontSize: 11, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  activityCard: {},
  activityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.white5 },
  activityTitle: { fontSize: 15, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  activityExport: { fontSize: 11, color: Colors.primaryContainer, fontFamily: 'Inter_500Medium' },
  activityRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderTopWidth: 1, borderTopColor: Colors.white5 },
  activityIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  activityInfo: { flex: 1, gap: 2 },
  activityLabel: { fontSize: 13, fontWeight: '500', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  activitySub: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  activityValue: { fontSize: 13, fontWeight: '700', fontFamily: 'SpaceGrotesk_700Bold' },
  receiveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 52, borderRadius: 12, gap: 8,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1, borderColor: Colors.primaryContainer,
  },
  actionBtnText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: Colors.surfaceContainerLow,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderTopWidth: 1, borderColor: Colors.white15,
    paddingTop: 12, paddingHorizontal: 24,
    gap: 16,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 9999,
    backgroundColor: Colors.outline, opacity: 0.4,
    alignSelf: 'center', marginBottom: 8,
  },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold', textAlign: 'center' },
  sheetSub: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: -8 },
  sheetOptions: {
    flexDirection: 'row', gap: 12,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: Colors.white15,
  },
  sheetOption: { flex: 1, alignItems: 'center', gap: 10 },
  sheetDivider: { width: 1, backgroundColor: Colors.white15 },
  sheetOptionIconBg: {
    width: 64, height: 64, borderRadius: 9999,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  sheetOptionIconBgGhost: {
    width: 64, height: 64, borderRadius: 9999,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: Colors.primaryContainer,
    backgroundColor: 'rgba(0,229,204,0.08)',
  },
  sheetOptionLabel: { fontSize: 14, fontWeight: '700', color: Colors.onSurface, letterSpacing: 1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  sheetOptionDesc: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 16 },
  sheetCancel: { alignItems: 'center', paddingVertical: 12 },
  sheetCancelText: { fontSize: 12, color: Colors.outline, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
});
