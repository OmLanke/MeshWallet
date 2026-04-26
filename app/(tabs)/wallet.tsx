import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { Colors } from '../../src/constants/colors';
import { StatusColors, StatusLabels } from '../../constants/design';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';
import { useWallet } from '../../src/hooks/useWallet';
import { useTransactionQueue } from '../../src/hooks/useTransactionQueue';

export default function WalletScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const [refreshing, setRefreshing] = useState(false);
  const { displayAddress, displayBalance, refreshBalance } = useWallet();
  const { transactions, refresh: refreshTxs } = useTransactionQueue(3);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshBalance();
    refreshTxs();
    setRefreshing(false);
  }, [refreshBalance, refreshTxs]);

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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryContainer} />
        }
      >
        {/* Balance */}
        <View style={styles.balanceSection}>
          <Text style={styles.balanceLabel}>TOTAL SECURED ASSETS</Text>
          <Text style={styles.balance}>{displayBalance}</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceCurrency}>ETH</Text>
            <TouchableOpacity onPress={() => router.push('/ledger')}>
              <Text style={styles.balanceAddr}>{displayAddress ?? '···'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Send card */}
        <GhostCard variant="lowest" style={styles.bumpCard}>
          <View style={styles.bumpInner}>
            <View style={styles.bumpTitleBlock}>
              <Text style={styles.bumpTitle}>Send Assets</Text>
              <Text style={styles.bumpSubtitle}>Manual address, QR scan, or BLE pairing</Text>
            </View>

            <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/send')} style={styles.bumpBtnWrapper}>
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
          </View>
        </GhostCard>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/receive')}
          style={styles.receiveBtn}
        >
          <Ionicons name="arrow-down" size={20} color={Colors.primaryContainer} />
          <Text style={styles.actionBtnText}>RECEIVE</Text>
        </TouchableOpacity>

        {/* Recent transactions */}
        {transactions.length > 0 ? (
          <GhostCard variant="low" style={styles.activityCard}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>Recent Activity</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
                <Text style={styles.activityExport}>View All</Text>
              </TouchableOpacity>
            </View>
            {transactions.map((tx) => {
              const amountEth = (() => {
                try { return parseFloat(ethers.formatEther(BigInt(tx.amount))).toFixed(4); } catch { return tx.amount; }
              })();
              return (
                <TouchableOpacity
                  key={tx.id}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/transaction/${tx.id}`)}
                  style={styles.activityRow}
                >
                  <View style={[styles.activityIcon, { backgroundColor: 'rgba(113,255,232,0.10)' }]}>
                    <Ionicons name="arrow-up-outline" size={16} color={Colors.primary} />
                  </View>
                  <View style={styles.activityInfo}>
                    <Text style={styles.activityLabel}>
                      {tx.to_address.slice(0, 6)}···{tx.to_address.slice(-4)}
                    </Text>
                    <Text style={styles.activitySub}>
                      {new Date(tx.timestamp).toLocaleTimeString()}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.activityValue}>-{amountEth} ETH</Text>
                    <View style={[styles.badge, { borderColor: StatusColors[tx.status] ?? Colors.outline }]}>
                      <View style={[styles.badgeDot, { backgroundColor: StatusColors[tx.status] ?? Colors.outline }]} />
                      <Text style={[styles.badgeText, { color: StatusColors[tx.status] ?? Colors.onSurfaceVariant }]}>
                        {StatusLabels[tx.status] ?? tx.status}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </GhostCard>
        ) : (
          <GhostCard variant="low" style={styles.activityCard}>
            <View style={{ padding: 32, alignItems: 'center', gap: 12 }}>
              <MaterialCommunityIcons name="transfer" size={40} color={Colors.onSurfaceVariant} style={{ opacity: 0.4 }} />
              <Text style={styles.activityTitle}>No Transactions Yet</Text>
              <Text style={{ fontSize: 13, color: Colors.outline, textAlign: 'center', fontFamily: 'Inter_400Regular', lineHeight: 20 }}>
                Send your first payment with manual, QR, or BLE transfer
              </Text>
            </View>
          </GhostCard>
        )}

        {/* Mesh status */}
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/(tabs)/network')}>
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
              <Text style={styles.meshTitle}>Mesh Network</Text>
              <Text style={styles.meshDesc}>
                Offline-first P2P mesh. All transactions are relayed via nearby devices until
                internet becomes available.
              </Text>
            </View>
          </GhostCard>
        </TouchableOpacity>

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
  balanceAddr: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium', opacity: 0.7 },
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
  meshCard: {},
  meshInner: { padding: 20, gap: 10 },
  meshTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meshIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(113,255,232,0.10)', alignItems: 'center', justifyContent: 'center' },
  meshBadge: { backgroundColor: Colors.surfaceContainerHighest, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: Colors.white15 },
  meshBadgeText: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  meshTitle: { fontSize: 18, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  meshDesc: { fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  receiveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 52, borderRadius: 12, gap: 8,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1, borderColor: Colors.primaryContainer,
  },
  actionBtnText: { fontSize: 13, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  activityCard: {},
  activityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.white5 },
  activityTitle: { fontSize: 15, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  activityExport: { fontSize: 11, color: Colors.primaryContainer, fontFamily: 'Inter_500Medium' },
  activityRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderTopWidth: 1, borderTopColor: Colors.white5 },
  activityIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  activityInfo: { flex: 1, gap: 2 },
  activityLabel: { fontSize: 13, fontWeight: '500', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  activitySub: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  activityValue: { fontSize: 13, fontWeight: '700', color: Colors.error, fontFamily: 'SpaceGrotesk_700Bold' },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
  },
  badgeDot: { width: 5, height: 5, borderRadius: 9999 },
  badgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.5, fontFamily: 'Inter_500Medium' },
});
