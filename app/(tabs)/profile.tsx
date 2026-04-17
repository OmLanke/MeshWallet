import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';
import { useWallet } from '../../src/context/WalletContext';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const router = useRouter();
  const [meshRelay, setMeshRelay] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const { address, displayAddress, balance, isConnected, connect, disconnect } = useWallet();

  async function handleDisconnect() {
    Alert.alert('Disconnect Wallet', 'Are you sure you want to disconnect?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          await disconnect();
          router.replace('/onboarding');
        },
      },
    ]);
  }

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>SETTINGS</Text>
        <Text style={styles.pageSubtitle}>Signal Architecture</Text>

        {/* Wallet card */}
        <GhostCard>
          <View style={styles.sectionInner}>
            <Text style={styles.sectionLabel}>CONNECTED WALLET</Text>
            {isConnected ? (
              <>
                <View style={styles.walletRow}>
                  <View style={styles.walletIconBg}>
                    <Ionicons name="wallet" size={20} color={Colors.primaryContainer} />
                  </View>
                  <View style={styles.walletInfo}>
                    <Text style={styles.walletAddr}>{displayAddress}</Text>
                    <Text style={styles.walletBalance}>{balance} ETH • Sepolia</Text>
                  </View>
                  <View style={styles.connectedDot} />
                </View>
                <TouchableOpacity onPress={handleDisconnect} style={styles.disconnectBtn}>
                  <Ionicons name="log-out-outline" size={16} color={Colors.error} />
                  <Text style={styles.disconnectText}>DISCONNECT</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity onPress={connect} style={styles.connectBtn}>
                <Text style={styles.connectBtnText}>CONNECT WALLET</Text>
              </TouchableOpacity>
            )}
          </View>
        </GhostCard>

        <GhostCard>
          <View style={styles.sectionInner}>
            <Text style={styles.sectionLabel}>NETWORK</Text>
            <View style={styles.row}>
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle}>Mesh Relay</Text>
                <Text style={styles.rowDesc}>Relay encrypted packets for nearby devices</Text>
              </View>
              <Switch
                value={meshRelay}
                onValueChange={setMeshRelay}
                trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primaryContainer }}
                thumbColor={meshRelay ? Colors.onPrimary : Colors.onSurfaceVariant}
              />
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: Colors.white5, marginTop: 4, paddingTop: 14 }]}>
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle}>Gateway Auto-Sync</Text>
                <Text style={styles.rowDesc}>Auto-broadcast when internet is detected</Text>
              </View>
              <Switch
                value={autoSync}
                onValueChange={setAutoSync}
                trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primaryContainer }}
                thumbColor={autoSync ? Colors.onPrimary : Colors.onSurfaceVariant}
              />
            </View>
          </View>
        </GhostCard>

        <GhostCard>
          <View style={styles.sectionInner}>
            <Text style={styles.sectionLabel}>BUILD INFO</Text>
            {[
              { label: 'BUILD_REF', value: '8492-X-SYNC' },
              { label: 'AUTH_PROTOCOL', value: 'SIG_LEVEL_4' },
              { label: 'NETWORK', value: 'Sepolia Testnet' },
              { label: 'ADDRESS', value: displayAddress || '—' },
            ].map((item) => (
              <View key={item.label} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{item.label}</Text>
                <Text style={styles.infoValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        </GhostCard>
      </ScrollView>

      <BottomNav activeTab="profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { fontSize: 32, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1, fontFamily: 'SpaceGrotesk_700Bold' },
  pageSubtitle: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', marginTop: -8 },
  sectionInner: { padding: 16, gap: 14 },
  sectionLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  walletRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  walletIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(0,229,204,0.1)', alignItems: 'center', justifyContent: 'center' },
  walletInfo: { flex: 1, gap: 3 },
  walletAddr: { fontSize: 15, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  walletBalance: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  connectedDot: { width: 8, height: 8, borderRadius: 9999, backgroundColor: '#22c55e' },
  disconnectBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,75,75,0.3)', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  disconnectText: { fontSize: 11, fontWeight: '700', color: Colors.error, letterSpacing: 1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  connectBtn: { backgroundColor: Colors.primaryContainer, borderRadius: 10, height: 46, alignItems: 'center', justifyContent: 'center' },
  connectBtnText: { fontSize: 13, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowInfo: { flex: 1, gap: 3 },
  rowTitle: { fontSize: 14, fontWeight: '600', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  rowDesc: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: Colors.white5 },
  infoLabel: { fontSize: 10, fontWeight: '700', color: Colors.outline, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_500Medium' },
  infoValue: { fontSize: 12, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
});
