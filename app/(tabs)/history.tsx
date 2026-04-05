import { useState } from 'react';
import { View, Text, Switch, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMeshStore } from '../../src/store/meshStore';
import { useWalletStore } from '../../src/store/walletStore';

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const ORANGE = '#F59E0B';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';

function SettingsRow({
  icon, title, description, right, onPress,
}: {
  icon: string;
  title: string;
  description?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.settingsRow}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.settingsRowIcon}>
        <Text style={styles.settingsRowIconText}>{icon}</Text>
      </View>
      <View style={styles.settingsRowBody}>
        <Text style={styles.settingsRowTitle}>{title}</Text>
        {description && (
          <Text style={styles.settingsRowDesc}>{description}</Text>
        )}
      </View>
      {right && <View style={styles.settingsRowRight}>{right}</View>}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const [meshRelayEnabled, setMeshRelayEnabled] = useState(true);
  const [gatewaySync, setGatewaySync] = useState(true);
  const { connectedPeers, relayBuffer } = useMeshStore();
  const { address } = useWalletStore();

  const pendingPackets = relayBuffer.length;
  const latency = 142;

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

        {/* Page title */}
        <View style={styles.pageTitleRow}>
          <Text style={styles.pageSubLabel}>SIGNAL ARCHITECTURE</Text>
          <Text style={styles.pageTitle}>System_Protocol</Text>
          <View style={styles.syncActiveBadge}>
            <View style={styles.syncActiveDot} />
            <Text style={styles.syncActiveText}>ASYNCHRONOUS SYNC ACTIVE</Text>
          </View>
        </View>

        {/* Queue Status */}
        <View style={[styles.card, styles.queueCard]}>
          <View style={styles.queueAccent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.queueTitle}>Queue Status</Text>
            <Text style={styles.queueLatency}>
              Network latency:{' '}
              <Text style={{ color: TEXT }}>{latency}ms</Text>
            </Text>
          </View>
          <View style={styles.queueCountBox}>
            <Text style={styles.queueCount}>{String(pendingPackets).padStart(2, '0')}</Text>
            <Text style={styles.queueCountLabel}>PENDING{'\n'}PACKETS</Text>
          </View>
        </View>

        {/* Module Configuration */}
        <Text style={styles.moduleLabel}>MODULE CONFIGURATION</Text>

        <View style={styles.card}>
          <SettingsRow
            icon="🔑"
            title="Encryption Key Management"
            description="Hardware-bound RSA-4096 clusters"
            right={<Text style={styles.arrowChevron}>›</Text>}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="✦"
            title="Mesh Relay Mode"
            description={meshRelayEnabled ? 'ENABLED • ON' : 'DISABLED • OFF'}
            right={
              <Switch
                value={meshRelayEnabled}
                onValueChange={setMeshRelayEnabled}
                trackColor={{ false: BORDER, true: BLUE }}
                thumbColor={TEXT}
              />
            }
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="✓"
            title="Gateway Auto-Sync"
            description="Delta-encoding verification enabled"
            right={
              <Switch
                value={gatewaySync}
                onValueChange={setGatewaySync}
                trackColor={{ false: BORDER, true: BLUE }}
                thumbColor={TEXT}
              />
            }
          />
        </View>

        {/* Manual sync unavailable */}
        <View style={styles.manualSyncBtn}>
          <Text style={styles.manualSyncIcon}>☁</Text>
          <Text style={styles.manualSyncText}>MANUAL SYNC UNAVAILABLE</Text>
        </View>
        <Text style={styles.airGapNote}>
          System currently in Air-Gapped mode. Connect to secure terminal to override.
        </Text>

        {/* Build info */}
        <View style={styles.buildInfo}>
          <Text style={styles.buildLine}>BUILD_REF: 8492-X-SYNC</Text>
          <Text style={styles.buildLine}>AUTH_PROTOCOL: SIG_LEVEL_4</Text>
          <Text style={styles.buildLine}>CORE_TEMP: 32C</Text>
          {address && (
            <Text style={[styles.buildLine, { marginTop: 4 }]}>
              ADDR: {address.slice(0, 8)}...{address.slice(-4)}
            </Text>
          )}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { color: BLUE, fontSize: 14, fontWeight: '700' },
  headerTitle: { color: TEXT, fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },
  headerMenu: { color: TEXT2, fontSize: 18 },
  // Page title
  pageTitleRow: { paddingHorizontal: 20, marginBottom: 20 },
  pageSubLabel: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  pageTitle: { color: TEXT, fontSize: 32, fontWeight: '900', marginBottom: 10 },
  syncActiveBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  syncActiveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ORANGE },
  syncActiveText: { color: ORANGE, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  // Cards
  card: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, overflow: 'hidden',
  },
  // Queue card
  queueCard: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 },
  queueAccent: { width: 4, position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: ORANGE },
  queueTitle: { color: TEXT, fontSize: 18, fontWeight: '800', marginBottom: 4 },
  queueLatency: { color: TEXT3, fontSize: 12 },
  queueCountBox: { alignItems: 'flex-end' },
  queueCount: { color: ORANGE, fontSize: 40, fontWeight: '900', lineHeight: 44 },
  queueCountLabel: { color: TEXT3, fontSize: 9, fontWeight: '700', letterSpacing: 1, textAlign: 'right' },
  // Module label
  moduleLabel: {
    color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
    marginHorizontal: 16, marginBottom: 10,
  },
  // Settings row
  settingsRow: {
    flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14,
  },
  settingsRowIcon: {
    width: 44, height: 44, backgroundColor: CARD2,
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  settingsRowIconText: { fontSize: 20 },
  settingsRowBody: { flex: 1 },
  settingsRowTitle: { color: TEXT, fontSize: 14, fontWeight: '700', marginBottom: 3 },
  settingsRowDesc: { color: TEXT3, fontSize: 11 },
  settingsRowRight: { justifyContent: 'center' },
  arrowChevron: { color: TEXT2, fontSize: 22, fontWeight: '300' },
  rowDivider: { height: 1, backgroundColor: BORDER, marginLeft: 74 },
  // Manual sync
  manualSyncBtn: {
    marginHorizontal: 16, marginBottom: 8,
    backgroundColor: CARD2, borderRadius: 10,
    borderWidth: 1, borderColor: BORDER,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, gap: 10, opacity: 0.5,
  },
  manualSyncIcon: { color: TEXT3, fontSize: 16 },
  manualSyncText: { color: TEXT3, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  airGapNote: {
    color: TEXT3, fontSize: 11, textAlign: 'center',
    marginHorizontal: 20, marginBottom: 24, lineHeight: 16,
  },
  // Build info
  buildInfo: { marginHorizontal: 20, gap: 3 },
  buildLine: { color: TEXT3, fontSize: 10, fontFamily: 'monospace' },
});
