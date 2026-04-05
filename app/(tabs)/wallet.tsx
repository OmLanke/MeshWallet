import { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWalletStore } from '../../src/store/walletStore';
import { getRecentTransactions, StoredTransaction } from '../../src/db/TransactionRepo';

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const ORANGE = '#F59E0B';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';
const GREEN = '#10B981';
const RED = '#EF4444';

const TX_COLORS: Record<string, string> = {
  QUEUED_LOCAL: TEXT3,
  IN_MESH: ORANGE,
  GATEWAY_RECEIVED: BLUE,
  BROADCAST: BLUE,
  CONFIRMED: GREEN,
  FAILED: RED,
};

const TX_STATUS_LABEL: Record<string, string> = {
  QUEUED_LOCAL: 'QUEUED LOCAL',
  IN_MESH: 'MESH PENDING • BROADCAST SEARCHING...',
  GATEWAY_RECEIVED: 'SYNCED • VERIFIED',
  BROADCAST: 'SYNCED • VERIFIED',
  CONFIRMED: 'SYNCED • VERIFIED BY NODES',
  FAILED: 'FAILED',
};

function TxRow({ tx, myAddress }: { tx: StoredTransaction; myAddress: string }) {
  const isOutgoing = tx.from === myAddress;
  const sign = isOutgoing ? '↗' : '↙';
  const iconBg = isOutgoing ? '#1C1407' : CARD2;
  const iconColor = isOutgoing ? ORANGE : BLUE;
  const dateObj = new Date(tx.createdAt);
  const timeStr = dateObj.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  const shortId = `${tx.txId.slice(0, 4)}...${tx.txId.slice(-3)}`;
  const label = isOutgoing ? `Paid ${tx.amount} BTC` : `Received ${tx.amount} BTC`;
  const statusColor = TX_COLORS[tx.status] ?? TEXT3;
  const statusLabel = TX_STATUS_LABEL[tx.status] ?? tx.status;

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
    { h: 40, c: BLUE }, { h: 55, c: BLUE }, { h: 35, c: BLUE },
    { h: 70, c: ORANGE }, { h: 45, c: BLUE }, { h: 60, c: ORANGE },
    { h: 30, c: BLUE }, { h: 50, c: BLUE },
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
          <Text style={[styles.chartLabelSub, { color: ORANGE }]}>0.002%</Text>
        </View>
      </View>
    </View>
  );
}

export default function WalletScreen() {
  const router = useRouter();
  const { address, balance, pendingOutgoing } = useWalletStore();
  const recentTxs: StoredTransaction[] = address ? getRecentTransactions(address, 3) : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>((•))</Text>
            <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
          </View>
          <Text style={styles.headerMenu}>⊞</Text>
        </View>

        {/* Offline status banner */}
        <View style={styles.offlineBanner}>
          <View style={styles.offlineLeft}>
            <View style={styles.offlineAccent} />
            <Text style={styles.offlineIcon}>((•))</Text>
            <View>
              <Text style={styles.offlineTitle}>OFFLINE - MESH MODE</Text>
              <Text style={styles.offlineSubtitle}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.nodesChip}>
            <View style={styles.nodesDot} />
            <Text style={styles.nodesText}>4 NODES{'\n'}NEARBY</Text>
          </View>
        </View>

        {/* Balance card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>LOCAL ARCHIVE BALANCE</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceAmount}>{balance || '0.000'} BTC</Text>
            <View style={styles.balanceWalletIcon}>
              <Text style={styles.balanceWalletGlyph}>⬜</Text>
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
              <Text style={styles.sendBtnText}>▶  SEND</Text>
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
            <Text style={[styles.securityVal, { color: ORANGE }]}>ISOLATED</Text>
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
          <TouchableOpacity>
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

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { color: BLUE, fontSize: 14, fontWeight: '700' },
  headerTitle: { color: TEXT, fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },
  headerMenu: { color: TEXT2, fontSize: 18 },
  // Offline banner
  offlineBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 8,
    paddingVertical: 12, paddingHorizontal: 10, overflow: 'hidden',
  },
  offlineLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  offlineAccent: { position: 'absolute', left: -10, top: -20, bottom: -20, width: 3, backgroundColor: ORANGE },
  offlineIcon: { color: TEXT3, fontSize: 13 },
  offlineTitle: { color: TEXT, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  offlineSubtitle: { color: ORANGE, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  nodesChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nodesDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ORANGE },
  nodesText: { color: TEXT, fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textAlign: 'right' },
  // Balance card
  balanceCard: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10,
    padding: 20,
  },
  balanceLabel: { color: TEXT2, fontSize: 10, fontWeight: '600', letterSpacing: 1.5, marginBottom: 8 },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  balanceAmount: { color: TEXT, fontSize: 34, fontWeight: '900', letterSpacing: -0.5, lineHeight: 40 },
  balanceWalletIcon: {
    width: 44, height: 44, backgroundColor: CARD2,
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  balanceWalletGlyph: { color: TEXT3, fontSize: 20 },
  balanceUSD: { color: TEXT2, fontSize: 12, marginTop: 4, marginBottom: 16 },
  pendingText: { color: ORANGE, fontSize: 11, fontWeight: '700', marginBottom: 12 },
  balanceActions: { flexDirection: 'row', gap: 10 },
  sendBtn: { flex: 1, backgroundColor: BLUE, paddingVertical: 14, borderRadius: 6, alignItems: 'center' },
  sendBtnText: { color: TEXT, fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  receiveBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 6, alignItems: 'center',
    borderWidth: 1.5, borderColor: BORDER,
  },
  receiveBtnText: { color: TEXT, fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  // Cards
  card: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 16,
  },
  cardSectionLabel: { color: TEXT3, fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 12 },
  // Security
  securityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  securityKey: { color: TEXT2, fontSize: 13 },
  securityVal: { color: TEXT, fontSize: 13, fontWeight: '700' },
  syncRow: { marginTop: 4, marginBottom: 4 },
  syncBarTrack: { height: 3, backgroundColor: BORDER, borderRadius: 2, overflow: 'hidden' },
  syncBarFill: { height: '100%', backgroundColor: BLUE, borderRadius: 2 },
  syncLabel: { color: TEXT3, fontSize: 10, fontWeight: '600', letterSpacing: 0.5, marginTop: 4 },
  // Activity
  activityHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    marginHorizontal: 16, marginBottom: 12,
  },
  activityTitle: { color: TEXT, fontSize: 16, fontWeight: '800' },
  activitySub: { color: TEXT2, fontSize: 11, marginTop: 2 },
  viewAllText: { color: BLUE, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  emptyText: { color: TEXT3, fontSize: 12, textAlign: 'center', paddingVertical: 12 },
  // TxRow
  txRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: 16, marginBottom: 10, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 14,
  },
  txIcon: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  txIconText: { fontSize: 18, fontWeight: '700' },
  txBody: { flex: 1 },
  txLabel: { color: TEXT, fontSize: 14, fontWeight: '700', marginBottom: 3 },
  txStatus: { fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
  txMeta: { alignItems: 'flex-end' },
  txTime: { color: TEXT2, fontSize: 10, marginBottom: 2 },
  txId: { color: TEXT3, fontSize: 10 },
  // Chart
  chart: {
    marginHorizontal: 16, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 16,
  },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 80, marginBottom: 10 },
  bar: { flex: 1, borderRadius: 2, minHeight: 8 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  chartLabelTitle: { color: TEXT3, fontSize: 10, fontWeight: '600', letterSpacing: 0.8 },
  chartLabelSub: { color: TEXT2, fontSize: 11, fontWeight: '700', marginTop: 2 },
});
