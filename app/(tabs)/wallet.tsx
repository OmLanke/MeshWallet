import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';

const ACTIVITY = [
  { id: '1', type: 'out', label: 'Broadcast Signal Sent', sub: 'Node ID: MK-992-X', value: '+0.002 ETH', valueColor: Colors.onSurface },
  { id: '2', type: 'in', label: 'Inbound Peer Handshake', sub: 'Node ID: AN-012-Y', value: 'Verified', valueColor: Colors.onSurfaceVariant },
];

export default function WalletScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;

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
        {/* Balance */}
        <View style={styles.balanceSection}>
          <Text style={styles.balanceLabel}>TOTAL SECURED ASSETS</Text>
          <Text style={styles.balance}>42,912.84</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceCurrency}>ETH</Text>
            <Text style={styles.balanceChange}>+2.4%</Text>
          </View>
        </View>

        {/* BUMP + stats */}
        <GhostCard variant="lowest" style={styles.bumpCard}>
          <View style={styles.bumpInner}>
            <View style={styles.bumpTitleBlock}>
              <Text style={styles.bumpTitle}>Initialize Protocol</Text>
              <Text style={styles.bumpSubtitle}>Broadcast encrypted heartbeat to surrounding mesh nodes</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/bump')}
              style={styles.bumpBtnWrapper}
            >
              <View style={styles.bumpGlow} />
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bumpBtn}
              >
                <MaterialCommunityIcons name="lightning-bolt" size={48} color={Colors.onPrimary} />
                <Text style={styles.bumpBtnText}>BUMP</Text>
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
        <View style={styles.actionRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/send')}
            style={styles.actionBtnWrapper}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionBtn}
            >
              <Ionicons name="arrow-up" size={20} color={Colors.onPrimary} />
              <Text style={styles.actionBtnText}>SEND</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/receive')}
            style={[styles.actionBtnWrapper, styles.actionBtnGhost]}
          >
            <Ionicons name="arrow-down" size={20} color={Colors.primaryContainer} />
            <Text style={[styles.actionBtnText, { color: Colors.primaryContainer }]}>RECEIVE</Text>
          </TouchableOpacity>
        </View>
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
  balanceChange: { fontSize: 14, fontWeight: '500', color: Colors.primary, fontFamily: 'Inter_500Medium' },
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
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtnWrapper: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionBtn: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionBtnGhost: { backgroundColor: Colors.surfaceContainer, borderWidth: 1, borderColor: Colors.primaryContainer, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52 },
  actionBtnText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
});
