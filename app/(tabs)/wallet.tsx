import { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useWalletStore } from '../../src/store/walletStore';
import { getRecentTransactions, StoredTransaction } from '../../src/db/TransactionRepo';

const STATUS_COLORS: Record<string, string> = {
  QUEUED_LOCAL: '#888',
  IN_MESH: '#FFD700',
  GATEWAY_RECEIVED: '#00BFFF',
  BROADCAST: '#00BFFF',
  CONFIRMED: '#00FF41',
  FAILED: '#FF3333',
};

const STATUS_ABBR: Record<string, string> = {
  QUEUED_LOCAL: 'QUE',
  IN_MESH: 'MES',
  GATEWAY_RECEIVED: 'GWY',
  BROADCAST: 'BCT',
  CONFIRMED: 'CNF',
  FAILED: 'ERR',
};

function TxRow({ tx, myAddress }: { tx: StoredTransaction; myAddress: string }) {
  const isOutgoing = tx.from === myAddress;
  const counterparty = isOutgoing ? tx.to : tx.from;
  const sign = isOutgoing ? '-' : '+';
  const dateStr = new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const timeStr = new Date(tx.createdAt).toLocaleTimeString('en-GB', { hour12: false });

  return (
    <View style={styles.txRow}>
      <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[tx.status] ?? '#888' }]}>
        <Text style={styles.statusText}>{STATUS_ABBR[tx.status] ?? tx.status}</Text>
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txAmount}>
          <Text style={{ color: isOutgoing ? '#FF3333' : '#00FF41' }}>{sign}</Text>
          {tx.amount} ETH
        </Text>
        <Text style={styles.txCounterparty}>
          {isOutgoing ? 'TO: ' : 'FROM: '}{counterparty.slice(0, 6)}...{counterparty.slice(-4)}
        </Text>
        <Text style={styles.txTime}>{dateStr} // {timeStr}</Text>
      </View>
    </View>
  );
}

export default function WalletScreen() {
  const router = useRouter();
  const { address, balance, pendingOutgoing } = useWalletStore();

  const recentTxs: StoredTransaction[] = address ? getRecentTransactions(address, 3) : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>SOVEREIGN_CONSOLE</Text>
        <View style={styles.addressRow}>
          <Text style={styles.statusDot}>●</Text>
          <Text style={styles.address}>
            {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '—'}
          </Text>
        </View>
      </View>

      <View style={styles.systemStatus}>
        <Text style={styles.systemStatusText}>
          {'> INITIALIZING SECURE_CHANNEL... OK'}
        </Text>
        <Text style={styles.systemStatusText}>
          {'> SYNCING LEDGER_STATE... 100%'}
        </Text>
        <Text style={styles.systemStatusText}>
          {'NODE_ONLINE // SYNC_COMPLETE [99.98%]'}
        </Text>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Liquid Assets</Text>
        <Text style={styles.balanceAmount}>{balance} ETH</Text>
        {BigInt(pendingOutgoing || '0') > 0n && (
          <View style={styles.pendingRow}>
            <Text style={styles.pendingAmount}>{pendingOutgoing} ETH</Text>
            <Text style={styles.pendingLabel}>PENDING_CLEARANCE</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/pay')}>
          <Text style={styles.actionBtnText}>↗ SEND</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnOutline]} onPress={() => router.push('/receive')}>
          <Text style={[styles.actionBtnText, styles.actionBtnOutlineText]}>↙ RECEIVE</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.recentSection}>
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Recent Telemetry</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
            <Text style={styles.viewAll}>View_All_Logs</Text>
          </TouchableOpacity>
        </View>

        {recentTxs.length === 0 ? (
          <Text style={styles.emptyText}>No transactions yet.</Text>
        ) : (
          recentTxs.map(tx => (
            <TxRow key={tx.txId} tx={tx} myAddress={address ?? ''} />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  headerLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12, fontWeight: '700' },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { color: '#00FF41', fontSize: 10 },
  address: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12 },
  systemStatus: { marginBottom: 16, gap: 2 },
  systemStatusText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6 },
  balanceCard: {
    borderWidth: 1, borderColor: '#00FF41', padding: 20, marginBottom: 20,
  },
  balanceLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.7, marginBottom: 4 },
  balanceAmount: { color: '#00FF41', fontFamily: 'monospace', fontSize: 36, fontWeight: '900' },
  pendingRow: { flexDirection: 'row', gap: 10, marginTop: 8, alignItems: 'center' },
  pendingAmount: { color: '#FFD700', fontFamily: 'monospace', fontSize: 12 },
  pendingLabel: { color: '#FFD700', fontFamily: 'monospace', fontSize: 10, opacity: 0.8 },
  actions: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionBtn: { flex: 1, backgroundColor: '#00FF41', padding: 14, alignItems: 'center' },
  actionBtnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#00FF41' },
  actionBtnText: { color: '#000', fontFamily: 'monospace', fontWeight: '900', fontSize: 13 },
  actionBtnOutlineText: { color: '#00FF41' },
  recentSection: { flex: 1 },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12, fontWeight: '700' },
  viewAll: { color: '#007A1F', fontFamily: 'monospace', fontSize: 11 },
  emptyText: { color: '#007A1F', fontFamily: 'monospace', fontSize: 11 },
  txRow: { flexDirection: 'row', gap: 12, marginBottom: 10, alignItems: 'center' },
  statusBadge: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  statusText: { color: '#000', fontFamily: 'monospace', fontSize: 9, fontWeight: '700' },
  txInfo: { flex: 1 },
  txAmount: { color: '#00FF41', fontFamily: 'monospace', fontSize: 14, fontWeight: '700' },
  txCounterparty: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.8 },
  txTime: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.5 },
});
