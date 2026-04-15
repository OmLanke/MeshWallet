import { useState, useEffect } from 'react';
import { View, Text, Switch, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useWalletStore } from '../../src/store/walletStore';
import { db } from '../../src/db/schema';
import { Colors, Fonts, Radius, Spacing } from '../../constants/design';

function SettingsRow({
  iconName, title, description, right, onPress,
}: {
  iconName: React.ComponentProps<typeof Ionicons>['name'];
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
        <Ionicons name={iconName} size={20} color={Colors.blueLight} />
      </View>
      <View style={styles.settingsRowBody}>
        <Text style={styles.settingsRowTitle}>{title}</Text>
        {description && <Text style={styles.settingsRowDesc}>{description}</Text>}
      </View>
      {right && <View style={styles.settingsRowRight}>{right}</View>}
    </TouchableOpacity>
  );
}

function useSqliteRelayCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function refresh() {
      try {
        const row = db.getFirstSync(
          `SELECT COUNT(*) as cnt FROM relay_buffer WHERE forwarded = 0`
        ) as { cnt: number } | null;
        setCount(row?.cnt ?? 0);
      } catch {
        setCount(0);
      }
    }
    refresh();
    const timer = setInterval(refresh, 4000);
    return () => clearInterval(timer);
  }, []);

  return count;
}

export default function SettingsScreen() {
  const [meshRelayEnabled, setMeshRelayEnabled] = useState(true);
  const [gatewaySync, setGatewaySync] = useState(true);
  const { address } = useWalletStore();
  const pendingPackets = useSqliteRelayCount();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerSignal}>((•))</Text>
            <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
          </View>
        </View>

        {/* Page title */}
        <View style={styles.pageTitleBlock}>
          <Text style={styles.pageOver}>SIGNAL ARCHITECTURE</Text>
          <Text style={styles.pageTitle}>System_Protocol</Text>
          <View style={styles.syncBadge}>
            <View style={styles.syncBadgeDot} />
            <Text style={styles.syncBadgeText}>ASYNCHRONOUS SYNC ACTIVE</Text>
          </View>
        </View>

        {/* Queue Status */}
        <View style={[styles.card, styles.queueCard]}>
          <View style={styles.queueAccentBar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.queueTitle}>Queue Status</Text>
            <Text style={styles.queueSub}>
              Pending relay packets:{' '}
              <Text style={{ color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold' }}>
                {pendingPackets}
              </Text>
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
            iconName="key"
            title="Encryption Key Management"
            description="Hardware-bound ECDSA secp256k1 keypair"
            right={<Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />}
          />
          <View style={styles.rowSep} />
          <SettingsRow
            iconName="radio"
            title="Mesh Relay Mode"
            description={meshRelayEnabled ? 'ENABLED • RELAYING PACKETS' : 'DISABLED • OFF'}
            right={
              <Switch
                value={meshRelayEnabled}
                onValueChange={setMeshRelayEnabled}
                trackColor={{ false: Colors.card3, true: Colors.blue }}
                thumbColor={Colors.textPrimary}
              />
            }
          />
          <View style={styles.rowSep} />
          <SettingsRow
            iconName="cloud-upload"
            title="Gateway Auto-Sync"
            description="Delta-encoding verification enabled"
            right={
              <Switch
                value={gatewaySync}
                onValueChange={setGatewaySync}
                trackColor={{ false: Colors.card3, true: Colors.blue }}
                thumbColor={Colors.textPrimary}
              />
            }
          />
        </View>

        {/* Manual Sync (disabled) */}
        <View style={styles.manualSyncBtn}>
          <Ionicons name="cloud" size={16} color={Colors.textTertiary} />
          <Text style={styles.manualSyncText}>MANUAL SYNC UNAVAILABLE</Text>
        </View>
        <Text style={styles.airGapNote}>
          System currently in Air-Gapped mode. Connect to secure terminal to override.
        </Text>

        {/* Build Info */}
        <View style={styles.buildCard}>
          {[
            ['BUILD_REF', '8492-X-SYNC'],
            ['AUTH_PROTOCOL', 'SIG_LEVEL_4'],
            ['CORE_TEMP', '32C'],
            address ? ['ADDR', `${address.slice(0, 8)}...${address.slice(-4)}`] : null,
          ].filter(Boolean).map(([key, val]) => (
            <View key={key} style={styles.buildRow}>
              <Text style={styles.buildKey}>{key}</Text>
              <Text style={styles.buildVal}>{val}</Text>
            </View>
          ))}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, paddingTop: 12, paddingBottom: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerSignal: { color: Colors.blueLight, ...Fonts.labelMd },
  headerTitle: { color: Colors.textPrimary, ...Fonts.headlineSm, letterSpacing: 1.5 },

  pageTitleBlock: { paddingHorizontal: Spacing.lg, marginBottom: 20 },
  pageOver: { ...Fonts.labelSm, color: Colors.textTertiary, marginBottom: 6 },
  pageTitle: { color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 32, marginBottom: 10 },
  syncBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  syncBadgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.orange },
  syncBadgeText: { ...Fonts.labelMd, color: Colors.orange },

  card: {
    marginHorizontal: Spacing.lg, marginBottom: 14, backgroundColor: Colors.card,
    borderRadius: Radius.lg, overflow: 'hidden',
  },
  queueCard: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 },
  queueAccentBar: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
    backgroundColor: Colors.orange,
  },
  queueTitle: { color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 18, marginBottom: 4 },
  queueSub: { ...Fonts.bodyMd, color: Colors.textTertiary },
  queueCountBox: { alignItems: 'flex-end' },
  queueCount: { color: Colors.orange, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 40, lineHeight: 44 },
  queueCountLabel: { ...Fonts.labelSm, color: Colors.textTertiary, textAlign: 'right' },

  moduleLabel: {
    ...Fonts.labelMd, color: Colors.textTertiary,
    marginHorizontal: Spacing.lg, marginBottom: 10,
  },
  settingsRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  settingsRowIcon: {
    width: 44, height: 44, backgroundColor: Colors.card2,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
  },
  settingsRowBody: { flex: 1 },
  settingsRowTitle: { color: Colors.textPrimary, ...Fonts.titleLg, marginBottom: 3 },
  settingsRowDesc: { ...Fonts.bodySm, color: Colors.textTertiary },
  settingsRowRight: { justifyContent: 'center' },
  rowSep: { height: 1, backgroundColor: Colors.card2, marginLeft: 74 },

  manualSyncBtn: {
    marginHorizontal: Spacing.lg, marginBottom: 8,
    backgroundColor: Colors.card2, borderRadius: Radius.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, gap: 10, opacity: 0.5,
  },
  manualSyncText: { ...Fonts.labelMd, color: Colors.textTertiary },
  airGapNote: {
    ...Fonts.bodySm, color: Colors.textTertiary, textAlign: 'center',
    marginHorizontal: Spacing.lg, marginBottom: 24, lineHeight: 16,
  },

  buildCard: {
    marginHorizontal: Spacing.lg, backgroundColor: Colors.card,
    borderRadius: Radius.md, padding: 14, gap: 6,
  },
  buildRow: { flexDirection: 'row', justifyContent: 'space-between' },
  buildKey: { ...Fonts.labelSm, color: Colors.textTertiary },
  buildVal: { ...Fonts.mono, color: Colors.textTertiary },
});
