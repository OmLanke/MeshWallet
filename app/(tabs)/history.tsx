import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useWalletStore } from '../../src/store/walletStore';
import { getTransactionsByAddress, StoredTransaction } from '../../src/db/TransactionRepo';

const STATUS_COLORS: Record<string, string> = {
  QUEUED_LOCAL: '#888888',
  IN_MESH: '#FFD700',
  GATEWAY_RECEIVED: '#00BFFF',
  BROADCAST: '#00BFFF',
  CONFIRMED: '#00FF41',
  FAILED: '#FF3333',
};

const FILTER_OPTIONS = ['ALL', 'PENDING', 'CONFIRMED', 'FAILED'] as const;
type Filter = typeof FILTER_OPTIONS[number];

function matches(tx: StoredTransaction, filter: Filter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'PENDING') return ['QUEUED_LOCAL', 'IN_MESH', 'GATEWAY_RECEIVED', 'BROADCAST'].includes(tx.status);
  if (filter === 'CONFIRMED') return tx.status === 'CONFIRMED';
  if (filter === 'FAILED') return tx.status === 'FAILED';
  return true;
}

function TxItem({ tx, myAddress }: { tx: StoredTransaction; myAddress: string }) {
  const isOutgoing = tx.from === myAddress;
  const counterparty = isOutgoing ? tx.to : tx.from;
  const sign = isOutgoing ? '-' : '+';
  const dateStr = new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = new Date(tx.createdAt).toLocaleTimeString('en-GB', { hour12: false });

  return (
    <View style={styles.item}>
      <View style={[styles.statusBar, { backgroundColor: STATUS_COLORS[tx.status] ?? '#888' }]} />
      <View style={styles.itemContent}>
        <View style={styles.itemRow}>
          <Text style={styles.amountText}>
            <Text style={{ color: isOutgoing ? '#FF3333' : '#00FF41' }}>{sign}</Text>
            {tx.amount} ETH
          </Text>
          <View style={[styles.badge, { backgroundColor: STATUS_COLORS[tx.status] ?? '#888' }]}>
            <Text style={styles.badgeText}>{tx.status.replace('_', ' ')}</Text>
          </View>
        </View>
        <Text style={styles.counterpartyText}>
          {isOutgoing ? 'TO: ' : 'FROM: '}
          {counterparty.slice(0, 8)}...{counterparty.slice(-4)}
        </Text>
        <Text style={styles.timeText}>{dateStr} // {timeStr}</Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { address } = useWalletStore();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [txs, setTxs] = useState<StoredTransaction[]>(() =>
    address ? getTransactionsByAddress(address) : []
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    if (address) setTxs(getTransactionsByAddress(address));
    setRefreshing(false);
  }, [address]);

  const filtered = txs.filter(tx => matches(tx, filter));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>TRANSACTION_LOG</Text>
        <View style={styles.systemStatus}>
          <View style={styles.dot} />
          <Text style={styles.systemStatusText}>NODE_ONLINE // SYNC_COMPLETE [99.98%]</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={tx => tx.txId}
        renderItem={({ item }) => <TxItem tx={item} myAddress={address ?? ''} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00FF41" />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No transactions found.</Text>
        }
        contentContainerStyle={filtered.length === 0 ? { flex: 1 } : undefined}
      />

      <View style={styles.logBar}>
        <Text style={styles.logBarText}>SYSTEM_LOG.TXT</Text>
        <View style={styles.logBarScanRow}>
          <Text style={styles.logBarScan}>[SCANNING...]</Text>
        </View>
      </View>
      <View style={styles.logTerminal}>
        <Text style={styles.logLine}>{`> FETCHING BLOCK DATA... SUCCESS`}</Text>
        <Text style={styles.logLine}>{`> DECRYPTING TRANSACTION_HISTORY... OK`}</Text>
        <Text style={styles.logLine}>{`> VALIDATING PEER ADDRESSES... ${txs.length} VERIFIED`}</Text>
        <Text style={styles.logLine}>{`> READY_`}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 0 },
  header: { padding: 20, paddingBottom: 10, gap: 6 },
  headerTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 16, fontWeight: '900', letterSpacing: 2 },
  systemStatus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00FF41' },
  systemStatusText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.8 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 10 },
  filterTab: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: '#007A1F',
  },
  filterTabActive: { borderColor: '#00FF41', backgroundColor: '#001A00' },
  filterTabText: { color: '#007A1F', fontFamily: 'monospace', fontSize: 11 },
  filterTabTextActive: { color: '#00FF41' },
  item: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#111' },
  statusBar: { width: 4 },
  itemContent: { flex: 1, padding: 16, gap: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 16, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#000', fontFamily: 'monospace', fontSize: 9, fontWeight: '700' },
  counterpartyText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, opacity: 0.8 },
  timeText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.5 },
  emptyText: { color: '#007A1F', fontFamily: 'monospace', fontSize: 12, textAlign: 'center', marginTop: 60 },
  logBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#111',
  },
  logBarText: { color: '#007A1F', fontFamily: 'monospace', fontSize: 10 },
  logBarScanRow: {},
  logBarScan: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10 },
  logTerminal: { paddingHorizontal: 20, paddingBottom: 12, gap: 3 },
  logLine: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.7 },
});
