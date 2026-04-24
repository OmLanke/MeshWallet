import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../src/constants/colors';
import { useWalletStore } from '../src/store/walletStore';
import { getLedger } from '../src/db/LedgerRepo';
import { flushPendingToGateway } from '../src/gateway/GatewaySync';
import { ethers } from 'ethers';
import { RPC_URL } from '../constants/chain';

interface LedgerData {
  address: string;
  balance: string;
  last_sync: number;
  last_nonce: number;
}

export default function LedgerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address } = useWalletStore();
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [onchainBalance, setOnchainBalance] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!address) return;
    const data = getLedger(address);
    if (data) setLedger(data);
    fetchOnchain();
  }, [address]);

  async function fetchOnchain() {
    if (!address) return;
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const bal = await provider.getBalance(address);
      setOnchainBalance(ethers.formatEther(bal));
    } catch {
      setOnchainBalance(null);
    }
  }

  async function handleSync() {
    setSyncing(true);
    try {
      await flushPendingToGateway();
      await fetchOnchain();
      if (address) {
        const data = getLedger(address);
        if (data) setLedger(data);
      }
    } finally {
      setSyncing(false);
    }
  }

  const localBalance = ledger?.balance
    ? (() => {
        try { return parseFloat(ethers.formatEther(BigInt(ledger.balance))).toFixed(6); } catch { return ledger.balance; }
      })()
    : '—';

  const lastSyncText = ledger?.last_sync
    ? new Date(ledger.last_sync).toLocaleString()
    : 'Never';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>On-Chain Ledger</Text>
        <TouchableOpacity onPress={handleSync} style={styles.syncBtn} disabled={syncing}>
          {syncing
            ? <ActivityIndicator size="small" color={Colors.primaryContainer} />
            : <Ionicons name="refresh" size={20} color={Colors.primaryContainer} />
          }
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}>
        {/* Address */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>WALLET ADDRESS</Text>
          <View style={styles.addrCard}>
            <MaterialCommunityIcons name="ethereum" size={20} color={Colors.primary} />
            <Text style={styles.addrText} selectable>{address ?? '—'}</Text>
          </View>
        </View>

        {/* Balances */}
        <View style={styles.balanceRow}>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>LOCAL BALANCE</Text>
            <Text style={styles.balanceValue}>{localBalance}</Text>
            <Text style={styles.balanceCurrency}>ETH (cached)</Text>
          </View>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>ON-CHAIN BALANCE</Text>
            <Text style={styles.balanceValue}>{onchainBalance ?? '—'}</Text>
            <Text style={styles.balanceCurrency}>ETH (Sepolia)</Text>
          </View>
        </View>

        {/* Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.sectionLabel}>LEDGER DETAILS</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Last Sync</Text>
            <Text style={styles.detailValue}>{lastSyncText}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Current Nonce</Text>
            <Text style={styles.detailValue}>{ledger?.last_nonce ?? 0}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Network</Text>
            <Text style={styles.detailValue}>Sepolia (11155111)</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Encryption</Text>
            <Text style={styles.detailValue}>AES-256-GCM</Text>
          </View>
        </View>

        {/* Sync CTA */}
        <TouchableOpacity
          style={[styles.syncCta, syncing && { opacity: 0.6 }]}
          onPress={handleSync}
          disabled={syncing}
          activeOpacity={0.8}
        >
          {syncing
            ? <ActivityIndicator color={Colors.onPrimary} size="small" />
            : <Ionicons name="cloud-upload-outline" size={20} color={Colors.onPrimary} />
          }
          <Text style={styles.syncCtaText}>{syncing ? 'Syncing…' : 'Flush to Gateway'}</Text>
        </TouchableOpacity>

        <Text style={styles.syncHint}>
          This will broadcast any queued transactions to the Sepolia testnet via RPC.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.white5 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  syncBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: 20, paddingTop: 24, gap: 20 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  addrCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.surfaceContainerLow, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.white10 },
  addrText: { flex: 1, fontSize: 11, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium', letterSpacing: 0.5 },
  balanceRow: { flexDirection: 'row', gap: 12 },
  balanceCard: { flex: 1, backgroundColor: Colors.surfaceContainerLow, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.white10, gap: 4 },
  balanceLabel: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  balanceValue: { fontSize: 24, fontWeight: '700', color: Colors.primaryContainer, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: -0.5 },
  balanceCurrency: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  detailsCard: { backgroundColor: Colors.surfaceContainerLow, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.white10, gap: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  detailValue: { fontSize: 12, fontWeight: '500', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  divider: { height: 1, backgroundColor: Colors.white5 },
  syncCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 12, backgroundColor: Colors.primary, shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  syncCtaText: { fontSize: 14, fontWeight: '700', color: Colors.onPrimary, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 1 },
  syncHint: { fontSize: 11, color: Colors.outline, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 18 },
});
