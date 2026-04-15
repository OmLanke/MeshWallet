import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useWalletStore } from '../src/store/walletStore';
import { getTransactionsByAddress, StoredTransaction, TxStatus } from '../src/db/TransactionRepo';
import { Colors, Fonts, Radius, Spacing, StatusColors, StatusLabels } from '../constants/design';

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: TxStatus }) {
  const color = StatusColors[status] ?? Colors.textTertiary;
  const label = StatusLabels[status] ?? status;
  return (
    <View style={[badgeStyles.pill, { backgroundColor: color + '22' }]}>
      <View style={[badgeStyles.dot, { backgroundColor: color }]} />
      <Text style={[badgeStyles.text, { color }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  dot: { width: 5, height: 5, borderRadius: 3 },
  text: { ...Fonts.labelSm, flexShrink: 1 },
});

// ── Direction icon ────────────────────────────────────────────────────────────

function DirectionIcon({ isSend }: { isSend: boolean }) {
  return (
    <View style={[dirStyles.box, { backgroundColor: isSend ? Colors.orangeFill : Colors.greenFill }]}>
      <Ionicons
        name={isSend ? 'arrow-up' : 'arrow-down'}
        size={18}
        color={isSend ? Colors.orange : Colors.green}
      />
    </View>
  );
}

const dirStyles = StyleSheet.create({
  box: {
    width: 44, height: 44, borderRadius: Radius.md,
    justifyContent: 'center', alignItems: 'center',
  },
});

// ── Transaction row ───────────────────────────────────────────────────────────

function TxRow({ tx, myAddress }: { tx: StoredTransaction; myAddress: string }) {
  const isSend = tx.from.toLowerCase() === myAddress.toLowerCase();
  const peer = isSend ? tx.to : tx.from;
  const shortPeer = peer ? `${peer.slice(0, 8)}…${peer.slice(-4)}` : '—';
  const date = new Date(tx.createdAt).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <View style={txStyles.row}>
      <DirectionIcon isSend={isSend} />
      <View style={txStyles.body}>
        <View style={txStyles.topLine}>
          <Text style={txStyles.direction}>{isSend ? 'SENT' : 'RECEIVED'}</Text>
          <Text style={txStyles.amount}>{tx.amount} BTC</Text>
        </View>
        <Text style={txStyles.peer}>{shortPeer}</Text>
        <View style={txStyles.bottomLine}>
          <StatusBadge status={tx.status} />
          <Text style={txStyles.date}>{date}</Text>
        </View>
      </View>
    </View>
  );
}

const txStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', gap: 14, alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg, paddingVertical: 14,
  },
  body: { flex: 1, gap: 4 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  direction: { ...Fonts.titleLg, color: Colors.textPrimary },
  amount: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: Colors.textPrimary },
  peer: { ...Fonts.mono, color: Colors.textTertiary },
  bottomLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  date: { ...Fonts.labelSm, color: Colors.textTertiary },
});

// ── Separator ─────────────────────────────────────────────────────────────────

function Separator() {
  return <View style={{ height: 1, backgroundColor: Colors.card2, marginLeft: 74 }} />;
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={emptyStyles.container}>
      <View style={emptyStyles.iconBox}>
        <Ionicons name="receipt-outline" size={40} color={Colors.textTertiary} />
      </View>
      <Text style={emptyStyles.title}>NO TRANSACTIONS YET</Text>
      <Text style={emptyStyles.desc}>
        Transactions you send or receive will appear here once queued.
      </Text>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 12 },
  iconBox: {
    width: 80, height: 80, backgroundColor: Colors.card,
    borderRadius: Radius.xl, justifyContent: 'center', alignItems: 'center',
    marginBottom: 4,
  },
  title: { ...Fonts.labelMd, color: Colors.textTertiary },
  desc: { ...Fonts.bodyMd, color: Colors.textTertiary, textAlign: 'center', lineHeight: 20 },
});

// ── Main screen ───────────────────────────────────────────────────────────────

export default function LedgerScreen() {
  const router = useRouter();
  const { address } = useWalletStore();
  const [txs, setTxs] = useState<StoredTransaction[]>(() => {
    if (!address) return [];
    try { return getTransactionsByAddress(address); } catch { return []; }
  });
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(() => {
    if (!address) return;
    setRefreshing(true);
    try {
      setTxs(getTransactionsByAddress(address));
    } catch {
      setTxs([]);
    } finally {
      setRefreshing(false);
    }
  }, [address]);

  // Summary stats
  const sent = txs.filter(t => t.from.toLowerCase() === address?.toLowerCase()).length;
  const confirmed = txs.filter(t => t.status === 'CONFIRMED' || t.status === 'BROADCAST').length;
  const pending = txs.filter(t => t.status === 'QUEUED_LOCAL' || t.status === 'IN_MESH').length;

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

      {/* Page title */}
      <View style={styles.titleBlock}>
        <Text style={styles.overlineLabel}>TRANSACTION HISTORY</Text>
        <Text style={styles.pageTitle}>Ledger</Text>
      </View>

      {/* Summary stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{txs.length}</Text>
          <Text style={styles.statLabel}>TOTAL</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, { color: Colors.orange }]}>{pending}</Text>
          <Text style={styles.statLabel}>PENDING</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, { color: Colors.green }]}>{confirmed}</Text>
          <Text style={styles.statLabel}>CONFIRMED</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{sent}</Text>
          <Text style={styles.statLabel}>SENT</Text>
        </View>
      </View>

      {/* Transaction list */}
      <FlatList
        data={txs}
        keyExtractor={item => item.txId}
        renderItem={({ item }) => (
          <TxRow tx={item} myAddress={address ?? ''} />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={<EmptyState />}
        ListHeaderComponent={
          txs.length > 0 ? (
            <Text style={styles.listHeader}>
              {txs.length} transaction{txs.length !== 1 ? 's' : ''}
            </Text>
          ) : null
        }
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={Colors.blueLight}
            colors={[Colors.blueLight]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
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

  titleBlock: { paddingHorizontal: Spacing.lg, marginBottom: 16 },
  overlineLabel: { ...Fonts.labelSm, color: Colors.textTertiary, marginBottom: 4 },
  pageTitle: {
    color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 32,
  },

  statsRow: {
    flexDirection: 'row', marginHorizontal: Spacing.lg, marginBottom: 16, gap: 10,
  },
  statCard: {
    flex: 1, backgroundColor: Colors.card, borderRadius: Radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  statNum: {
    fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22,
    color: Colors.textPrimary, lineHeight: 26,
  },
  statLabel: { ...Fonts.labelSm, color: Colors.textTertiary, marginTop: 2 },

  listContent: { paddingBottom: 40 },
  listHeader: {
    ...Fonts.labelMd, color: Colors.textTertiary,
    paddingHorizontal: Spacing.lg, paddingTop: 4, paddingBottom: 12,
  },
});
