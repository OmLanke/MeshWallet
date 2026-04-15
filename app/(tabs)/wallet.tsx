import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useWalletStore } from '../../src/store/walletStore';
import { useMeshStore } from '../../src/store/meshStore';
import { getRecentTransactions, StoredTransaction } from '../../src/db/TransactionRepo';
import { Colors, Fonts, StatusColors, StatusLabels } from '../../constants/design';

function TxRow({ tx, myAddress }: { tx: StoredTransaction; myAddress: string }) {
  const isOutgoing = tx.from === myAddress;
  const sign = isOutgoing ? '↗' : '↙';
  const iconBg = isOutgoing ? Colors.orangeFill : Colors.blueFill;
  const iconColor = isOutgoing ? Colors.orange : Colors.blueLight;
  const dateObj = new Date(tx.createdAt);
  const timeStr = dateObj.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  const shortId = `${tx.txId.slice(0, 4)}...${tx.txId.slice(-3)}`;
  const label = isOutgoing ? `Paid ${tx.amount} BTC` : `Received ${tx.amount} BTC`;
  const statusColor = StatusColors[tx.status] ?? Colors.textTertiary;
  const statusLabel = StatusLabels[tx.status] ?? tx.status;

  return (
    <View style={styles.txRow}>
      <View style={[styles.txIcon, { backgroundColor: iconBg }]}>
        <Text style={[styles.txIconText, { color: iconColor }]}>{sign}</Text>
      </View>
      <View style={styles.txBody}>
        <Text style={styles.txLabel}>{label}</Text>
        <Text style={[styles.txStatus, { color: statusColor }]}>{statusLabel}</Text>
      </View>
      <View style={styles.txMeta}>
        <Text style={styles.txTime}>{timeStr} • {dateStr}</Text>
        <Text style={styles.txId}>ID: {shortId}</Text>
      </View>
    </View>
  );
}

function MiniBarChart() {
  const bars = [
    { h: 40, c: Colors.blueLight }, { h: 55, c: Colors.blueLight }, { h: 35, c: Colors.blueLight },
    { h: 70, c: Colors.orange },    { h: 45, c: Colors.blueLight }, { h: 60, c: Colors.orange },
    { h: 30, c: Colors.blueLight }, { h: 50, c: Colors.blueLight },
  ];
  return (
    <View style={styles.chart}>
      <View style={styles.chartBars}>
        {bars.map((b, i) => (
          <View key={i} style={[styles.bar, { height: b.h, backgroundColor: b.c }]} />
        ))}
      </View>
      <View style={styles.chartLabels}>
        <View>
          <Text style={styles.chartLabelTitle}>MESH_TRAFFIC</Text>
          <Text style={styles.chartLabelSub}>ACTIVE_FLOW</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.chartLabelTitle}>PACKET_LOSS</Text>
          <Text style={[styles.chartLabelSub, { color: Colors.orange }]}>0.002%</Text>
        </View>
      </View>
    </View>
  );
}

export default function WalletScreen() {
  const router = useRouter();
  const { address, balance, pendingOutgoing } = useWalletStore();
  const { connectedPeers } = useMeshStore();
  const [recentTxs, setRecentTxs] = useState<StoredTransaction[]>([]);

  useEffect(() => {
    if (address) {
      setRecentTxs(getRecentTransactions(address, 3));
    }
  }, [address]);

  const nodeCount = Math.max(connectedPeers.length, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <MaterialCommunityIcons name="access-point-network" size={18} color={Colors.blueLight} />
            <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
          </View>
          <MaterialCommunityIcons name="view-grid-outline" size={22} color={Colors.textSecondary} />
        </View>

        {/* Offline status banner */}
        <View style={styles.offlineBanner}>
          <View style={styles.offlineLeft}>
            <View style={styles.offlineAccent} />
            <MaterialCommunityIcons name="access-point-network-off" size={18} color={Colors.textTertiary} />
            <View>
              <Text style={styles.offlineTitle}>OFFLINE - MESH MODE</Text>
              <Text style={styles.offlineSubtitle}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.nodesChip}>
            <View style={styles.nodesDot} />
            <Text style={styles.nodesText}>{nodeCount} NODES{'\n'}NEARBY</Text>
          </View>
        </View>

        {/* Balance card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>LOCAL ARCHIVE BALANCE</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceAmount}>{balance || '0.000'} BTC</Text>
            <View style={styles.balanceWalletIcon}>
              <MaterialCommunityIcons name="wallet-outline" size={24} color={Colors.textTertiary} />
            </View>
          </View>
          <Text style={styles.balanceUSD}>≈ $0.00 USD (Last Cached)</Text>
          {BigInt(pendingOutgoing || '0') > 0n && (
            <Text style={styles.pendingText}>{pendingOutgoing} BTC PENDING</Text>
          )}
          <View style={styles.balanceActions}>
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={() => router.push('/(tabs)/send')}
            >
              <Ionicons name="arrow-up" size={14} color={Colors.textPrimary} />
              <Text style={styles.sendBtnText}>SEND</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.receiveBtn}
              onPress={() => router.push('/receive')}
            >
              <Text style={styles.receiveBtnText}>RECEIVE</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Security perimeter */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>SECURITY PERIMETER</Text>
          <View style={styles.securityRow}>
            <Text style={styles.securityKey}>Protocol</Text>
            <Text style={styles.securityVal}>SIGNAL_V4</Text>
          </View>
          <View style={styles.securityRow}>
            <Text style={styles.securityKey}>Encryption</Text>
            <Text style={styles.securityVal}>AES-256-GCM</Text>
          </View>
          <View style={styles.securityRow}>
            <Text style={styles.securityKey}>Air-Gap Status</Text>
            <Text style={[styles.securityVal, { color: Colors.orange }]}>ISOLATED</Text>
          </View>
          <View style={styles.syncRow}>
            <View style={styles.syncBarTrack}>
              <View style={[styles.syncBarFill, { width: '68%' }]} />
            </View>
          </View>
          <Text style={styles.syncLabel}>SYNC HEALTH: 68%</Text>
        </View>

        {/* Recent Activity */}
        <View style={styles.activityHeader}>
          <View>
            <Text style={styles.activityTitle}>Recent Activity</Text>
            <Text style={styles.activitySub}>Localized ledger records</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/ledger')}>
            <Text style={styles.viewAllText}>VIEW ALL LEDGER</Text>
          </TouchableOpacity>
        </View>

        {recentTxs.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>No transactions yet.</Text>
          </View>
        ) : (
          recentTxs.map(tx => (
            <TxRow key={tx.txId} tx={tx} myAddress={address ?? ''} />
          ))
        )}

        <MiniBarChart />

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { ...Fonts.titleLg, color: Colors.textPrimary, letterSpacing: 1.5 },
  offlineBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 14, backgroundColor: Colors.card,
    borderRadius: 8, paddingVertical: 12, paddingHorizontal: 14, overflow: 'hidden',
  },
  offlineLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  offlineAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: Colors.orange },
  offlineTitle: { ...Fonts.labelMd, color: Colors.textPrimary },
  offlineSubtitle: { ...Fonts.labelSm, color: Colors.orange },
  nodesChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nodesDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.orange },
  nodesText: { ...Fonts.labelSm, color: Colors.textPrimary, textAlign: 'right' },
  balanceCard: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: Colors.card,
    borderRadius: 10, padding: 20,
  },
  balanceLabel: { ...Fonts.labelMd, color: Colors.textSecondary, marginBottom: 8 },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  balanceAmount: { ...Fonts.displayLg, color: Colors.textPrimary },
  balanceWalletIcon: {
    width: 44, height: 44, backgroundColor: Colors.card2,
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  balanceUSD: { ...Fonts.bodyMd, color: Colors.textSecondary, marginTop: 4, marginBottom: 16 },
  pendingText: { ...Fonts.labelMd, color: Colors.orange, marginBottom: 12 },
  balanceActions: { flexDirection: 'row', gap: 10 },
  sendBtn: {
    flex: 1, backgroundColor: Colors.blue, paddingVertical: 14, borderRadius: 6,
    alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  sendBtnText: { ...Fonts.labelLg, color: Colors.textPrimary, letterSpacing: 1.5 },
  receiveBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 6, alignItems: 'center',
    backgroundColor: Colors.card2,
  },
  receiveBtnText: { ...Fonts.labelLg, color: Colors.textPrimary, letterSpacing: 1.5 },
  card: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: Colors.card,
    borderRadius: 10, padding: 16,
  },
  cardSectionLabel: { ...Fonts.labelSm, color: Colors.textTertiary, marginBottom: 12 },
  securityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  securityKey: { ...Fonts.bodyMd, color: Colors.textSecondary },
  securityVal: { ...Fonts.labelLg, color: Colors.textPrimary },
  syncRow: { marginTop: 4, marginBottom: 4 },
  syncBarTrack: { height: 3, backgroundColor: Colors.card3, borderRadius: 2, overflow: 'hidden' },
  syncBarFill: { height: '100%', backgroundColor: Colors.blueLight, borderRadius: 2 },
  syncLabel: { ...Fonts.labelSm, color: Colors.textTertiary, marginTop: 4 },
  activityHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    marginHorizontal: 16, marginBottom: 12,
  },
  activityTitle: { ...Fonts.headlineMd, color: Colors.textPrimary },
  activitySub: { ...Fonts.bodySm, color: Colors.textSecondary, marginTop: 2 },
  viewAllText: { ...Fonts.labelSm, color: Colors.blueLight, letterSpacing: 1 },
  emptyText: { ...Fonts.bodyMd, color: Colors.textTertiary, textAlign: 'center', paddingVertical: 12 },
  txRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: 16, marginBottom: 8, backgroundColor: Colors.card,
    borderRadius: 10, padding: 14,
  },
  txIcon: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  txIconText: { fontSize: 18, fontWeight: '700' },
  txBody: { flex: 1 },
  txLabel: { ...Fonts.titleLg, color: Colors.textPrimary, marginBottom: 3 },
  txStatus: { ...Fonts.labelSm, letterSpacing: 0.3 },
  txMeta: { alignItems: 'flex-end' },
  txTime: { ...Fonts.mono, color: Colors.textSecondary, marginBottom: 2 },
  txId: { ...Fonts.mono, color: Colors.textTertiary },
  chart: {
    marginHorizontal: 16, backgroundColor: Colors.card, borderRadius: 10, padding: 16,
  },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 80, marginBottom: 10 },
  bar: { flex: 1, borderRadius: 2, minHeight: 8, opacity: 0.85 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  chartLabelTitle: { ...Fonts.labelSm, color: Colors.textTertiary },
  chartLabelSub: { ...Fonts.labelLg, color: Colors.textSecondary, marginTop: 2 },
});
