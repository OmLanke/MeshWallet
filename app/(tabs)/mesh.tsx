import { useState } from 'react';
import { View, Text, Switch, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMeshStore } from '../../src/store/meshStore';
import { useMesh } from '../../src/hooks/useMesh';
import { Colors, Fonts, Radius, Spacing } from '../../constants/design';

function NodeBox({ label, isOrigin }: { label: string; isOrigin?: boolean }) {
  return (
    <View style={[styles.nodeBox, isOrigin && styles.nodeBoxOrigin]}>
      <Ionicons
        name="radio"
        size={18}
        color={isOrigin ? Colors.blueLight : Colors.textTertiary}
      />
      <Text style={[styles.nodeLabel, isOrigin && { color: Colors.textPrimary }]}>{label}</Text>
    </View>
  );
}

export default function MeshScreen() {
  const [relayEnabled, setRelayEnabled] = useState(false);
  const { connectedPeers, isScanning, eventLog } = useMeshStore();
  useMesh(relayEnabled);

  const peerCount = connectedPeers.length;
  const signalStrength = -62;
  const signalPct = Math.min(100, Math.max(0, (signalStrength + 100) * 2.6));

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

        {/* Status banner */}
        <View style={styles.statusBanner}>
          <View style={styles.statusBannerLeft}>
            <Text style={styles.statusBannerOver}>MESH NETWORK STATUS</Text>
            <Text style={styles.statusBannerTitle}>SIGNAL PROTOCOL</Text>
          </View>
          <View style={[styles.statusPill, relayEnabled ? styles.statusPillActive : styles.statusPillIdle]}>
            <View style={[styles.statusPillDot, { backgroundColor: relayEnabled ? Colors.green : Colors.textTertiary }]} />
            <Text style={[styles.statusPillText, { color: relayEnabled ? Colors.green : Colors.textTertiary }]}>
              {relayEnabled ? 'RELAY ON' : 'RELAY OFF'}
            </Text>
          </View>
        </View>

        {/* Topology Map */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardLabel}>NETWORK TOPOLOGY MAP</Text>
            <View style={styles.topoLegend}>
              <View style={[styles.topoDot, { backgroundColor: Colors.blueLight }]} />
              <View style={[styles.topoDot, { backgroundColor: Colors.orange }]} />
              <View style={[styles.topoDot, { backgroundColor: Colors.textTertiary }]} />
            </View>
          </View>
          <View style={styles.topoGrid}>
            <View style={[styles.topoCol, { justifyContent: 'center' }]}>
              <NodeBox label="ORIGIN_NODE" isOrigin />
            </View>
            <View style={styles.topoArrow}>
              <View style={styles.topoArrowLine} />
              <Ionicons name="chevron-forward" size={14} color={Colors.border} />
            </View>
            <View style={styles.topoCol}>
              <NodeBox label="NODE_77X" />
              <NodeBox label="NODE_12A" />
              <NodeBox label="NODE_99K" />
            </View>
          </View>
        </View>

        {/* Nearby Nodes */}
        <View style={styles.card}>
          <Text style={[styles.cardLabel, { textAlign: 'center' }]}>NEARBY NODES</Text>
          <Text style={styles.nearbyCount}>{Math.max(peerCount, 3)}</Text>
          <Text style={styles.nearbyDesc}>Validated peers within 15m radius</Text>
          {isScanning && (
            <View style={styles.scanningBanner}>
              <View style={styles.scanningDot} />
              <Text style={styles.scanningText}>Scanning for peers… (BLE Central active)</Text>
            </View>
          )}
        </View>

        {/* Mesh Routing Toggle */}
        <View style={[styles.card, styles.rowCard]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.cardTitleText}>MESH ROUTING</Text>
            <Text style={styles.meshDesc}>
              Relay encrypted packets for other air-gapped devices. Your device bridges using low-energy BLE.
            </Text>
            <View style={styles.e2eBadge}>
              <Ionicons name="shield-checkmark" size={12} color={Colors.textTertiary} />
              <Text style={styles.e2eText}>END-TO-END ENCRYPTED</Text>
            </View>
          </View>
          <Switch
            value={relayEnabled}
            onValueChange={setRelayEnabled}
            trackColor={{ false: Colors.card3, true: Colors.blue }}
            thumbColor={Colors.textPrimary}
          />
        </View>

        {/* Signal + Battery */}
        <View style={styles.card}>
          <View style={styles.signalRow}>
            <Text style={styles.cardLabel}>SIGNAL STRENGTH</Text>
            <Text style={styles.signalVal}>{signalStrength} dBm</Text>
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${signalPct}%` as any }]} />
          </View>
          <View style={[styles.signalRow, { marginTop: 12 }]}>
            <Text style={styles.cardLabel}>BATTERY IMPACT</Text>
            <Text style={[styles.signalVal, { color: Colors.orange }]}>LOW (2.4%)</Text>
          </View>
        </View>

        {/* Packet Propagation Path */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>PACKET PROPAGATION PATH</Text>
          <View style={{ marginTop: 12, gap: 0 }}>
            {/* Hop 1 */}
            <View style={styles.hopRow}>
              <View style={[styles.hopIconBox, { backgroundColor: Colors.blueFill }]}>
                <Text style={[styles.hopNum, { color: Colors.blueLight }]}>1</Text>
              </View>
              <View style={styles.hopConnector} />
              <View style={{ flex: 1 }}>
                <Text style={styles.hopTitle}>HOP 1: LOCAL_DEVICE</Text>
                <Text style={styles.hopDesc}>Packet hashed and queued for broadcast</Text>
                <Text style={styles.hopId}>ID: VAULT_PRIMARY_A1</Text>
              </View>
            </View>
            {/* Hop 2 */}
            <View style={styles.hopRow}>
              <View style={[styles.hopIconBox, { backgroundColor: Colors.orangeFill }]}>
                <Text style={[styles.hopNum, { color: Colors.orange }]}>2</Text>
              </View>
              <View style={[styles.hopConnector, { backgroundColor: Colors.orange }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.hopTitle}>HOP 2: PENDING_PEER</Text>
                <Text style={styles.hopDesc}>Identifying relay node with internet uplink</Text>
                <View style={styles.pendingDots}>
                  {[0, 1, 2].map(i => <View key={i} style={styles.pendingDot} />)}
                </View>
              </View>
            </View>
            {/* Hop 3 */}
            <View style={[styles.hopRow, { opacity: 0.35 }]}>
              <View style={[styles.hopIconBox, { backgroundColor: Colors.card2 }]}>
                <Text style={[styles.hopNum, { color: Colors.textTertiary }]}>3</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.hopTitle}>HOP 3: MESH_UPLINK</Text>
                <Text style={styles.hopDesc}>Awaiting handshake with cloud-enabled node</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Live Event Log */}
        {eventLog.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>MESH EVENT LOG</Text>
            <View style={styles.logBox}>
              {eventLog.slice(0, 8).map((entry, i) => (
                <Text key={i} style={styles.logEntry}>{entry}</Text>
              ))}
            </View>
          </View>
        )}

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
    paddingHorizontal: Spacing.lg, paddingTop: 12, paddingBottom: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerSignal: { color: Colors.blueLight, ...Fonts.labelMd },
  headerTitle: { color: Colors.textPrimary, ...Fonts.headlineSm, letterSpacing: 1.5 },

  statusBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: Spacing.lg, marginBottom: 14,
  },
  statusBannerLeft: {},
  statusBannerOver: { ...Fonts.labelSm, color: Colors.textTertiary },
  statusBannerTitle: { color: Colors.textPrimary, ...Fonts.headlineLg, marginTop: 2 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 6,
  },
  statusPillActive: { backgroundColor: Colors.greenFill },
  statusPillIdle: { backgroundColor: Colors.card2 },
  statusPillDot: { width: 7, height: 7, borderRadius: 4 },
  statusPillText: { ...Fonts.labelSm },

  card: {
    marginHorizontal: Spacing.lg, marginBottom: 14, backgroundColor: Colors.card,
    borderRadius: Radius.lg, padding: 16,
  },
  rowCard: { flexDirection: 'row', alignItems: 'flex-start' },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardLabel: { ...Fonts.labelMd, color: Colors.textTertiary, marginBottom: 4 },
  cardTitleText: { ...Fonts.titleLg, color: Colors.textSecondary, marginBottom: 4 },

  // Topology
  topoLegend: { flexDirection: 'row', gap: 6 },
  topoDot: { width: 8, height: 8, borderRadius: 4 },
  topoGrid: { flexDirection: 'row', alignItems: 'center', minHeight: 130 },
  topoCol: { gap: 10, flex: 1 },
  topoArrow: { flexDirection: 'row', alignItems: 'center', flex: 0.4, justifyContent: 'center' },
  topoArrowLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  nodeBox: {
    backgroundColor: Colors.card2, borderRadius: Radius.sm,
    paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center', gap: 4,
  },
  nodeBoxOrigin: { backgroundColor: Colors.blueFill },
  nodeLabel: { ...Fonts.labelSm, color: Colors.textTertiary, textAlign: 'center' },

  // Nearby nodes
  nearbyCount: { color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 52, textAlign: 'center', lineHeight: 60 },
  nearbyDesc: { ...Fonts.bodyMd, color: Colors.textSecondary, textAlign: 'center' },
  scanningBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.blueFill, borderRadius: Radius.sm, padding: 10, marginTop: 12,
  },
  scanningDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.blueLight },
  scanningText: { ...Fonts.labelLg, color: Colors.blueLight },

  // Mesh routing
  meshDesc: { ...Fonts.bodyMd, color: Colors.textSecondary, marginTop: 4, marginBottom: 10 },
  e2eBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  e2eText: { ...Fonts.labelSm, color: Colors.textTertiary },

  // Signal
  signalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  signalVal: { ...Fonts.labelLg, color: Colors.textPrimary },
  barTrack: { height: 4, backgroundColor: Colors.card3, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: Colors.blueLight, borderRadius: 2 },

  // Propagation hops
  hopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  hopIconBox: {
    width: 40, height: 40, borderRadius: Radius.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  hopNum: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 16 },
  hopConnector: {
    position: 'absolute', left: 19, top: 40, width: 2, height: 14,
    backgroundColor: Colors.blueLight,
  },
  hopTitle: { ...Fonts.titleLg, color: Colors.textPrimary, marginBottom: 3 },
  hopDesc: { ...Fonts.bodySm, color: Colors.textSecondary },
  hopId: { ...Fonts.labelSm, color: Colors.textTertiary, marginTop: 3 },
  pendingDots: { flexDirection: 'row', gap: 4, marginTop: 4 },
  pendingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.orange },

  // Event log
  logBox: { backgroundColor: Colors.card2, borderRadius: Radius.sm, padding: 12, marginTop: 8, gap: 6 },
  logEntry: { ...Fonts.mono, color: Colors.textTertiary },
});
