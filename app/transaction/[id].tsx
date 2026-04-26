import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Clipboard, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ethers } from 'ethers';
import { Colors } from '../../src/constants/colors';
import { StatusColors, StatusLabels } from '../../constants/design';
import { PulsingDot } from '../../src/components/PulsingDot';
import { getAllTransactions, type Transaction } from '../../src/db/TransactionRepo';
import { retryTransactionById } from '../../src/gateway/GatewaySync';

// Build journey steps based on status
function buildJourney(status: string) {
  const steps = [
    { label: 'QUEUED LOCALLY', key: 'QUEUED_LOCAL' },
    { label: 'IN MESH RELAY', key: 'IN_MESH' },
    { label: 'GATEWAY RECEIVED', key: 'GATEWAY_RECEIVED' },
    { label: 'BROADCAST', key: 'BROADCAST' },
    { label: 'CONFIRMED', key: 'CONFIRMED' },
  ];
  const idx = steps.findIndex((s) => s.key === status);
  return steps.map((s, i) => ({
    ...s,
    stepStatus: i < idx ? 'done' : i === idx ? 'active' : 'pending',
  }));
}

function JourneyNode({ item, isLast }: { item: ReturnType<typeof buildJourney>[0]; isLast: boolean }) {
  return (
    <View style={styles.journeyItem}>
      {!isLast && <View style={styles.journeyLine} />}
      <View style={styles.journeyIconCol}>
        {item.stepStatus === 'done' && (
          <View style={styles.nodeDone}>
            <Ionicons name="checkmark" size={12} color={Colors.onPrimary} />
          </View>
        )}
        {item.stepStatus === 'active' && (
          <View style={styles.nodeActive}>
            <PulsingDot color={Colors.tertiary} size={8} />
          </View>
        )}
        {item.stepStatus === 'pending' && <View style={styles.nodePending} />}
      </View>
      <View style={styles.journeyTextCol}>
        <Text style={[
          styles.journeyLabel,
          item.stepStatus === 'active' && { color: Colors.tertiary },
          item.stepStatus === 'pending' && { color: Colors.onSurfaceVariant, opacity: 0.4 },
        ]}>
          {item.label}
        </Text>
      </View>
    </View>
  );
}

const STUCK_STATUSES: string[] = ['QUEUED_LOCAL', 'IN_MESH', 'GATEWAY_RECEIVED'];

export default function TransactionDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tx, setTx] = useState<Transaction | null>(null);
  const [retrying, setRetrying] = useState(false);

  function reload() {
    const all = getAllTransactions();
    const found = all.find((t) => String(t.id) === id);
    setTx(found ?? null);
  }

  useEffect(() => {
    reload();
  }, [id]);

  async function handleRetry() {
    if (!tx) return;
    setRetrying(true);
    try {
      const txHash = await retryTransactionById(tx.id);
      Alert.alert('Broadcast Successful', `Transaction submitted.\nHash: ${txHash.slice(0, 14)}…`);
      reload();
    } catch (e: any) {
      const raw: string = e?.message ?? 'Unknown error';
      const msg = raw.includes('<!DOCTYPE') || raw.includes('<html') || raw.length > 200
        ? 'All RPC endpoints unreachable. Check your connection and try again.'
        : raw;
      Alert.alert('Retry Failed', msg);
    } finally {
      setRetrying(false);
    }
  }

  const shortAddr = (addr: string) => addr ? `${addr.slice(0, 6)}···${addr.slice(-4)}` : '—';

  const amountEth = tx
    ? (() => {
        try { return parseFloat(ethers.formatEther(BigInt(tx.amount))).toFixed(6); } catch { return tx.amount; }
      })()
    : '—';

  if (!tx) {
    return (
      <View style={[styles.root, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' }}>Transaction not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16, padding: 12 }}>
          <Text style={{ color: Colors.primaryContainer, fontFamily: 'Inter_500Medium' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const journey = buildJourney(tx.status);
  const statusColor = StatusColors[tx.status] ?? Colors.outline;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>TRANSACTION</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status badge */}
        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { borderColor: statusColor, backgroundColor: `${statusColor}18` }]}>
            <PulsingDot color={statusColor} size={8} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {StatusLabels[tx.status] ?? tx.status}
            </Text>
          </View>
        </View>

        {/* Amount hero */}
        <View style={styles.amountHero}>
          <Text style={styles.amountText}>-{amountEth} ETH</Text>
          <Text style={styles.amountSub}>{new Date(tx.timestamp).toLocaleString()}</Text>
        </View>

        {/* Packet Journey */}
        <View style={styles.journeyCard}>
          <View style={styles.journeyCardBg} />
          <Text style={styles.sectionLabel}>PACKET JOURNEY</Text>
          <View style={styles.journeyList}>
            {journey.map((item, i) => (
              <JourneyNode key={item.key} item={item} isLast={i === journey.length - 1} />
            ))}
          </View>
        </View>

        {/* Details card */}
        <View style={styles.detailCard}>
          <Text style={styles.sectionLabel}>TRANSACTION DETAILS</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>FROM</Text>
            <Text style={styles.detailValue}>{shortAddr(tx.from_address)}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>TO</Text>
            <Text style={styles.detailValue}>{shortAddr(tx.to_address)}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>NONCE</Text>
            <Text style={styles.detailValue}>{tx.nonce}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>CHAIN</Text>
            <Text style={styles.detailValue}>Sepolia ({tx.chain_id})</Text>
          </View>
          <View style={styles.detailDivider} />

          {tx.tx_hash ? (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>TX HASH</Text>
                <TouchableOpacity
                  style={styles.hashRow}
                  onPress={() => Clipboard.setString(tx.tx_hash ?? '')}
                >
                  <Text style={[styles.detailValue, { color: Colors.primaryContainer }]}>
                    {tx.tx_hash.slice(0, 10)}···
                  </Text>
                  <Ionicons name="copy-outline" size={14} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
              <View style={styles.detailDivider} />
            </>
          ) : null}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ENCRYPTED</Text>
            <View style={styles.encRow}>
              <View style={styles.encDot} />
              <Text style={[styles.detailValue, { color: Colors.primaryContainer }]}>AES-256-GCM</Text>
            </View>
          </View>
        </View>

        {/* Stealth Protection */}
        <View style={styles.stealthCard}>
          <View style={styles.stealthAccent} />
          <View style={styles.stealthContent}>
            <MaterialCommunityIcons name="shield-lock-outline" size={18} color={Colors.secondary} />
            <View style={styles.stealthText}>
              <Text style={styles.stealthTitle}>Stealth Protection Active</Text>
              <Text style={styles.stealthDesc}>
                This transaction is relayed anonymously through the mesh network. No IP or device metadata is exposed.
              </Text>
            </View>
          </View>
        </View>

        {/* Retry button for stuck transactions */}
        {STUCK_STATUSES.includes(tx.status) && (
          <TouchableOpacity
            style={[styles.retryBtn, retrying && { opacity: 0.6 }]}
            onPress={handleRetry}
            disabled={retrying}
            activeOpacity={0.8}
          >
            {retrying ? (
              <ActivityIndicator size="small" color={Colors.onPrimary} />
            ) : (
              <Ionicons name="refresh" size={16} color={Colors.onPrimary} />
            )}
            <Text style={styles.retryBtnText}>
              {retrying ? 'BROADCASTING…' : 'RETRY BROADCAST'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 14, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 2, fontFamily: 'SpaceGrotesk_700Bold' },
  scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  statusRow: { alignItems: 'center' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  amountHero: { alignItems: 'center', paddingVertical: 8, gap: 6 },
  amountText: { fontSize: 44, fontWeight: '700', color: Colors.error, letterSpacing: -1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  amountSub: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  journeyCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, padding: 20, gap: 16, overflow: 'hidden' },
  journeyCardBg: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.primaryContainer, opacity: 0.02 },
  sectionLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  journeyList: { gap: 0 },
  journeyItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingVertical: 10 },
  journeyLine: { position: 'absolute', left: 19, top: 34, bottom: -10, width: 2, backgroundColor: Colors.white15, zIndex: 0 },
  journeyIconCol: { width: 40, alignItems: 'center', paddingTop: 2, zIndex: 1 },
  nodeDone: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  nodeActive: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(249,188,72,0.15)', borderWidth: 1, borderColor: 'rgba(249,188,72,0.3)', alignItems: 'center', justifyContent: 'center' },
  nodePending: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceContainerHighest, borderWidth: 1, borderColor: Colors.white15 },
  journeyTextCol: { flex: 1, paddingTop: 4, gap: 3 },
  journeyLabel: { fontSize: 12, fontWeight: '700', color: Colors.onSurface, letterSpacing: 0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  detailCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, padding: 20, gap: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  detailDivider: { height: 1, backgroundColor: Colors.white5 },
  detailLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium', opacity: 0.6 },
  detailValue: { fontSize: 12, fontWeight: '500', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  hashRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  encRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  encDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.secondary },
  stealthCard: { borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201,191,255,0.2)', backgroundColor: 'rgba(71,32,202,0.1)', overflow: 'hidden' },
  stealthAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: Colors.secondary },
  stealthContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16, paddingLeft: 20 },
  stealthText: { flex: 1, gap: 4 },
  stealthTitle: { fontSize: 13, fontWeight: '600', color: Colors.secondary, fontFamily: 'SpaceGrotesk_700Bold' },
  stealthDesc: { fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 17, fontFamily: 'Inter_400Regular' },
  retryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16 },
  retryBtnText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, fontFamily: 'SpaceGrotesk_700Bold' },
});
