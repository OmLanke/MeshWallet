import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { Header } from '../../src/components/Header';
import { StatusBadge } from '../../src/components/StatusBadge';

const TRANSACTIONS = {
  today: [
    { id: '1', name: 'vitalik.eth', addr: '0x71...E8F1', time: '14:22', amount: '-1.250 ETH', usd: '$3,420.12', status: 'sent' as const, accentColor: '#FF4B4B' },
    { id: '2', name: 'Node_Alpha', addr: '0xa8...d2f', time: '09:15', amount: '+0.450 ETH', usd: '$1,232.10', status: 'received' as const, accentColor: Colors.primaryContainer },
  ],
  yesterday: [
    { id: '3', name: 'Vault Distribution', addr: 'Oct 23, 23:59 • Automatic', time: '', amount: '0.012 ETH', usd: '$32.84', status: 'pending' as const, accentColor: Colors.tertiaryFixedDim },
    { id: '4', name: 'Internal Rebalance', addr: 'Wallet A → B • 18:04', time: '', amount: '5.000 ETH', usd: '$13,680.50', status: 'internal' as const, accentColor: 'rgba(255,255,255,0.2)' },
    { id: '5', name: 'Cyber_Link', addr: 'Invoice #882 • 12:30', time: '', amount: '-0.089 ETH', usd: '$243.68', status: 'settled' as const, accentColor: '#FF4B4B' },
  ],
};

type TxItem = (typeof TRANSACTIONS.today | typeof TRANSACTIONS.yesterday)[number];
function TxCard({ tx }: { tx: TxItem }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => router.push(`/transaction/${tx.id}`)}
      style={styles.txCard}
    >
      <View style={[styles.txAccent, { backgroundColor: tx.accentColor }]} />
      <View style={styles.txBody}>
        <View style={styles.txLeft}>
          <View style={styles.txAvatar}>
            <Text style={styles.txAvatarText}>{tx.name[0].toUpperCase()}</Text>
          </View>
          <View style={styles.txInfo}>
            <View style={styles.txNameRow}>
              <Text style={styles.txName}>{tx.name}</Text>
              <StatusBadge status={tx.status} />
            </View>
            <Text style={styles.txAddr}>{tx.addr}{tx.time ? ` • ${tx.time}` : ''}</Text>
          </View>
        </View>
        <View style={styles.txRight}>
          <Text style={[styles.txAmount, tx.status === 'received' && { color: Colors.primaryContainer }]}>{tx.amount}</Text>
          <Text style={styles.txUsd}>{tx.usd}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View>
            <Text style={styles.heroTitle}>History</Text>
            <Text style={styles.heroSub}>Real-time ledger of your peer-to-peer exchanges.</Text>
          </View>
          <View style={styles.heroActions}>
            <TouchableOpacity style={styles.csvBtn}>
              <Text style={styles.csvBtnText}>Export CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.newTransferBtn}>
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.newTransferGradient}
              >
                <Text style={styles.newTransferText}>New Transfer</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Total Outbound', value: '24,500.00', unit: 'ETH', color: Colors.onSurface },
            { label: 'Total Inbound', value: '12,180.50', unit: 'ETH', color: Colors.primary },
            { label: 'Active Nodes', value: '14', unit: 'Relays', color: Colors.onSurface },
          ].map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statCardLabel}>{s.label}</Text>
              <Text style={[styles.statCardValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statCardUnit}>{s.unit}</Text>
            </View>
          ))}
        </View>

        {/* Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>
          <Text style={styles.dateGroup}>TODAY</Text>
          {TRANSACTIONS.today.map((tx) => <TxCard key={tx.id} tx={tx} />)}
          <Text style={[styles.dateGroup, { marginTop: 20 }]}>YESTERDAY</Text>
          {TRANSACTIONS.yesterday.map((tx) => <TxCard key={tx.id} tx={tx} />)}
        </View>

        <TouchableOpacity style={styles.loadMoreBtn}>
          <Text style={styles.loadMoreText}>Load Previous Entries</Text>
        </TouchableOpacity>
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
  csvBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: Colors.surfaceContainer, borderWidth: 1, borderColor: Colors.white5 },
  csvBtnText: { fontSize: 13, color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  newTransferBtn: { borderRadius: 10, overflow: 'hidden' },
  newTransferGradient: { paddingHorizontal: 16, paddingVertical: 10 },
  newTransferText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, fontFamily: 'SpaceGrotesk_700Bold' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: '#141420', borderRadius: 12, borderWidth: 1, borderColor: Colors.white15, padding: 14, gap: 4 },
  statCardLabel: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  statCardValue: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  statCardUnit: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  dateGroup: { fontSize: 9, fontWeight: '700', color: Colors.outline, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium', paddingHorizontal: 4 },
  txCard: { backgroundColor: '#141420', borderRadius: 12, borderWidth: 1, borderColor: Colors.white15, flexDirection: 'row', overflow: 'hidden' },
  txAccent: { width: 5 },
  txBody: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  txAvatar: { width: 40, height: 40, borderRadius: 9999, backgroundColor: Colors.surfaceContainerHighest, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.white5 },
  txAvatarText: { fontSize: 16, fontWeight: '700', color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_700Bold' },
  txInfo: { flex: 1, gap: 4 },
  txNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  txName: { fontSize: 14, fontWeight: '700', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  txAddr: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  txRight: { alignItems: 'flex-end', gap: 3 },
  txAmount: { fontSize: 16, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  txUsd: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  loadMoreBtn: { paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.white10, backgroundColor: Colors.surfaceContainerLow, alignItems: 'center' },
  loadMoreText: { fontSize: 13, color: Colors.onSurfaceVariant, fontFamily: 'Inter_500Medium' },
});
