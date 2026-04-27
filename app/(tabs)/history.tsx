import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { ethers } from 'ethers';
import { Colors } from '../../src/constants/colors';
import { StatusColors, StatusLabels } from '../../constants/design';
import { BottomNav } from '../../src/components/BottomNav';
import { Header } from '../../src/components/Header';
import { useTransactionQueue } from '../../src/hooks/useTransactionQueue';
import { useWalletStore } from '../../src/store/walletStore';
import type { Transaction } from '../../src/db/TransactionRepo';
import { reconcileBroadcastTransactions } from '../../src/gateway/GatewaySync';

function TxCard({ tx }: { tx: Transaction }) {
  const router = useRouter();
  const myAddress = useWalletStore((s: { address: string | null }) => s.address);
  const isOut = tx.from_address.toLowerCase() === myAddress?.toLowerCase();

  const amountEth = (() => {
    try { return parseFloat(ethers.formatEther(BigInt(tx.amount))).toFixed(4); } catch { return tx.amount; }
  })();

  const date = new Date(tx.timestamp);
  const label = isOut
    ? `To ${tx.to_address.slice(0, 6)}···${tx.to_address.slice(-4)}`
    : `From ${tx.from_address.slice(0, 6)}···${tx.from_address.slice(-4)}`;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push(`/transaction/${tx.id}`)}
      style={styles.txCard}
    >
      <View style={[styles.txAccent, { backgroundColor: StatusColors[tx.status] ?? Colors.outline }]} />
      <View style={styles.txBody}>
        <View style={styles.txLeft}>
          <View style={styles.txAvatar}>
            <Text style={styles.txAvatarText}>{isOut ? '↑' : '↓'}</Text>
          </View>
          <View style={styles.txInfo}>
            <View style={styles.txNameRow}>
              <Text style={styles.txName} numberOfLines={1}>{label}</Text>
            </View>
            <View style={styles.txMetaRow}>
              <Text style={styles.txAddr} numberOfLines={1}>
                {date.toLocaleDateString()} • {date.toLocaleTimeString()}
              </Text>
              <View style={[styles.badge, { borderColor: StatusColors[tx.status] ?? Colors.outline }]}>
                <View style={[styles.badgeDot, { backgroundColor: StatusColors[tx.status] ?? Colors.outline }]} />
                <Text style={[styles.badgeText, { color: StatusColors[tx.status] ?? Colors.onSurfaceVariant }]}>
                  {StatusLabels[tx.status] ?? tx.status}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <View style={styles.txRight}>
          <Text style={[styles.txAmount, { color: isOut ? Colors.error : Colors.primaryContainer }]}>
            {isOut ? '-' : '+'}{amountEth} ETH
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const router = useRouter();
  const { transactions, refresh } = useTransactionQueue();
  const [refreshing, setRefreshing] = useState(false);
  const [rechecking, setRechecking] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    refresh();
    setRefreshing(false);
  };

  const stuckBroadcastCount = transactions.filter((tx) => tx.status === 'BROADCAST').length;

  const onRecheckBroadcasts = async () => {
    setRechecking(true);
    try {
      const result = await reconcileBroadcastTransactions();
      refresh();
      Alert.alert(
        'Broadcast Recheck Complete',
        `Checked ${result.checked}\nConfirmed ${result.confirmed}\nFailed ${result.failed}\nStill pending ${result.pending}`,
      );
    } catch (err: any) {
      Alert.alert('Recheck Failed', err?.message ?? 'Could not recheck broadcast transactions.');
    } finally {
      setRechecking(false);
    }
  };

  const groups: Record<string, Transaction[]> = {};
  for (const tx of transactions) {
    const date = new Date(tx.timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    let key: string;
    if (date.toDateString() === today.toDateString()) key = 'TODAY';
    else if (date.toDateString() === yesterday.toDateString()) key = 'YESTERDAY';
    else key = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    if (!groups[key]) groups[key] = [];
    groups[key].push(tx);
  }

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryContainer} />
        }
      >
        <View style={styles.hero}>
          <View>
            <Text style={styles.heroTitle}>History</Text>
            <Text style={styles.heroSub}>Your peer-to-peer transaction ledger.</Text>
          </View>
          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.newTransferBtn}
              onPress={() => router.push('/send')}
            >
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.newTransferGradient}
              >
                <Text style={styles.newTransferText}>New Transfer</Text>
              </LinearGradient>
            </TouchableOpacity>
            {stuckBroadcastCount > 0 ? (
              <TouchableOpacity
                style={[styles.recheckBtn, rechecking && { opacity: 0.6 }]}
                onPress={onRecheckBroadcasts}
                disabled={rechecking}
                activeOpacity={0.8}
              >
                {rechecking ? (
                  <ActivityIndicator size="small" color={Colors.onPrimary} />
                ) : null}
                <Text style={styles.recheckText}>
                  {rechecking ? 'Checking...' : `Recheck Broadcast (${stuckBroadcastCount})`}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {transactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No Transactions Yet</Text>
            <Text style={styles.emptySub}>Your transaction history will appear here after your first transfer.</Text>
          </View>
        ) : (
          <View style={styles.section}>
            {Object.entries(groups).map(([dateKey, txs]) => (
              <View key={dateKey}>
                <Text style={styles.dateGroup}>{dateKey}</Text>
                {txs.map((tx) => <TxCard key={tx.id} tx={tx} />)}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomNav activeTab="history" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 20, gap: 16 },
  hero: { gap: 14 },
  heroTitle: { fontSize: 40, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  heroSub: { fontSize: 13, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  heroActions: { flexDirection: 'row', gap: 10 },
  newTransferBtn: { borderRadius: 10, overflow: 'hidden' },
  newTransferGradient: { paddingHorizontal: 16, paddingVertical: 10 },
  newTransferText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, fontFamily: 'SpaceGrotesk_700Bold' },
  recheckBtn: {
    borderRadius: 10,
    backgroundColor: Colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: Colors.white15,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recheckText: { fontSize: 12, fontWeight: '700', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  section: { gap: 10 },
  dateGroup: { fontSize: 9, fontWeight: '700', color: Colors.outline, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium', paddingHorizontal: 4 },
  txCard: { backgroundColor: '#141420', borderRadius: 12, borderWidth: 1, borderColor: Colors.white15, flexDirection: 'row', overflow: 'hidden' },
  txAccent: { width: 5 },
  txBody: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, marginRight: 12 },
  txAvatar: { width: 40, height: 40, borderRadius: 9999, backgroundColor: Colors.surfaceContainerHighest, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.white5 },
  txAvatarText: { fontSize: 16, fontWeight: '700', color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_700Bold' },
  txInfo: { flex: 1, gap: 5, minWidth: 0 },
  txNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  txName: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  txMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  txAddr: { flexShrink: 1, fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  txRight: { minWidth: 112, alignItems: 'flex-end', justifyContent: 'center' },
  txAmount: { fontSize: 16, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 0 },
  badgeDot: { width: 5, height: 5, borderRadius: 9999 },
  badgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.5, fontFamily: 'Inter_500Medium' },
  emptyCard: { padding: 32, alignItems: 'center', gap: 12, backgroundColor: Colors.surfaceContainerLow, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  emptySub: { fontSize: 13, color: Colors.outline, textAlign: 'center', fontFamily: 'Inter_400Regular', lineHeight: 20 },
});
