import { useState } from 'react';
import { View, Text, Switch, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMeshStore } from '../../src/store/meshStore';
import { useMesh } from '../../src/hooks/useMesh';

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const BLUE_FILL = '#1D3461';
const ORANGE = '#F59E0B';
const ORANGE_FILL = '#1C1407';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';

function NodeBox({ label, isOrigin }: { label: string; isOrigin?: boolean }) {
  return (
    <View style={[styles.nodeBox, isOrigin && styles.nodeBoxOrigin]}>
      <Text style={styles.nodeIcon}>📡</Text>
      <Text style={[styles.nodeLabel, isOrigin && { color: TEXT }]}>{label}</Text>
    </View>
  );
}

export default function MeshScreen() {
  const [relayEnabled, setRelayEnabled] = useState(false);
  const { connectedPeers, isScanning } = useMeshStore();
  useMesh(relayEnabled);

  const latestTxId = '0x8a...4b';
  const signalStrength = -62;
  const signalPct = Math.min(100, Math.max(0, (signalStrength + 100) * 2.6));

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

        {/* TX header card */}
        <View style={styles.txHeaderCard}>
          <Text style={styles.txBroadcastLabel}>TRANSACTION_BROADCAST_ACTIVE</Text>
          <Text style={styles.txId}>Transaction ID: {latestTxId}</Text>
          <View style={styles.txPositionRow}>
            <Text style={styles.txPositionKey}>Current{'\n'}Position:</Text>
            <Text style={styles.txPositionVal}>Hop 1 (Your{'\n'}Device)</Text>
          </View>
          <View style={styles.searchingBanner}>
            <View style={styles.searchingDot} />
            <Text style={styles.searchingText}>Searching for Next Hop... (BLE Mesh Active)</Text>
          </View>
        </View>

        {/* Topology Map */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>NETWORK TOPOLOGY MAP</Text>
            <View style={styles.topoLegend}>
              <View style={[styles.topoDot, { backgroundColor: BLUE }]} />
              <View style={[styles.topoDot, { backgroundColor: ORANGE }]} />
              <View style={[styles.topoDot, { backgroundColor: TEXT3 }]} />
            </View>
          </View>
          <View style={styles.topoGrid}>
            <View style={[styles.topoCol, { justifyContent: 'center' }]}>
              <NodeBox label="ORIGIN_NODE" isOrigin />
            </View>
            <View style={styles.topoSpacer} />
            <View style={styles.topoCol}>
              <NodeBox label="NODE_77X" />
              <NodeBox label="NODE_12A" />
              <NodeBox label="NODE_99K" />
            </View>
          </View>
        </View>

        {/* Nearby Nodes */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>NEARBY NODES</Text>
          <Text style={styles.nearbyCount}>{Math.max(connectedPeers.length, 3)}</Text>
          <Text style={styles.nearbyDesc}>Validated peers within 15m radius</Text>
        </View>

        {/* Mesh Routing Toggle */}
        <View style={[styles.sectionCard, styles.rowCard]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.sectionTitle}>MESH ROUTING</Text>
            <Text style={styles.meshRoutingDesc}>
              Participate in Mesh Routing to help relay encrypted packets for other air-gapped devices. Your device will act as a bridge using low-energy signal protocols.
            </Text>
            <View style={styles.e2eBadge}>
              <Text style={styles.e2eIcon}>🛡</Text>
              <Text style={styles.e2eText}>END-TO-END ENCRYPTED</Text>
            </View>
          </View>
          <Switch
            value={relayEnabled}
            onValueChange={setRelayEnabled}
            trackColor={{ false: BORDER, true: BLUE }}
            thumbColor={TEXT}
          />
        </View>

        {/* Signal + Battery */}
        <View style={styles.sectionCard}>
          <View style={styles.signalRow}>
            <Text style={styles.signalLabel}>SIGNAL STRENGTH</Text>
            <Text style={styles.signalVal}>{signalStrength} dBm</Text>
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${signalPct}%` }]} />
          </View>
          <View style={[styles.signalRow, { marginTop: 12 }]}>
            <Text style={styles.signalLabel}>BATTERY IMPACT</Text>
            <Text style={[styles.signalVal, { color: ORANGE }]}>LOW (2.4%)</Text>
          </View>
        </View>

        {/* Packet Propagation Path */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>PACKET PROPAGATION PATH</Text>
          <View style={styles.propList}>
            <View style={styles.propItem}>
              <View style={[styles.propIconBox, { backgroundColor: BLUE_FILL }]}>
                <Text style={[styles.propIcon, { color: BLUE }]}>1</Text>
              </View>
              <View style={styles.propLine} />
              <View style={{ flex: 1 }}>
                <Text style={styles.propItemTitle}>HOP 1: LOCAL_DEVICE</Text>
                <Text style={styles.propItemDesc}>Packet hashed and queued for broadcast</Text>
                <Text style={styles.propItemId}>ID: VAULT_PRIMARY_A1</Text>
              </View>
            </View>

            <View style={styles.propItem}>
              <View style={[styles.propIconBox, { backgroundColor: ORANGE_FILL }]}>
                <Text style={[styles.propIcon, { color: ORANGE }]}>2</Text>
              </View>
              <View style={[styles.propLine, { backgroundColor: ORANGE }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.propItemTitle}>HOP 2: PENDING_PEER</Text>
                <Text style={styles.propItemDesc}>Identifying relay node with internet uplink</Text>
                <View style={styles.pendingDots}>
                  {[0, 1, 2].map(i => (
                    <View key={i} style={styles.pendingDot} />
                  ))}
                </View>
              </View>
            </View>

            <View style={[styles.propItem, { opacity: 0.35 }]}>
              <View style={[styles.propIconBox, { backgroundColor: CARD2 }]}>
                <Text style={[styles.propIcon, { color: TEXT3 }]}>3</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.propItemTitle}>HOP 3: MESH_UPLINK</Text>
                <Text style={styles.propItemDesc}>Awaiting handshake with cloud-enabled node</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 20 }} />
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
  // TX header card
  txHeaderCard: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 18,
  },
  txBroadcastLabel: { color: TEXT3, fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  txId: { color: TEXT, fontSize: 20, fontWeight: '900', marginBottom: 10 },
  txPositionRow: { flexDirection: 'row', gap: 20, marginBottom: 14 },
  txPositionKey: { color: TEXT2, fontSize: 12, lineHeight: 18 },
  txPositionVal: { color: TEXT, fontSize: 12, fontWeight: '700', lineHeight: 18 },
  searchingBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#1C1407', borderRadius: 8, padding: 12,
    borderWidth: 1, borderColor: '#3D2800',
  },
  searchingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ORANGE },
  searchingText: { color: ORANGE, fontSize: 12, fontWeight: '600' },
  // Section card
  sectionCard: {
    marginHorizontal: 16, marginBottom: 14, backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 16,
  },
  rowCard: { flexDirection: 'row', alignItems: 'flex-start' },
  sectionTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  sectionLabel: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center', marginBottom: 6 },
  // Topology
  topoLegend: { flexDirection: 'row', gap: 6 },
  topoDot: { width: 8, height: 8, borderRadius: 4 },
  topoGrid: { flexDirection: 'row', alignItems: 'center', minHeight: 140 },
  topoCol: { gap: 10, flex: 1 },
  topoSpacer: { flex: 0.4 },
  nodeBox: {
    backgroundColor: CARD2, borderRadius: 8,
    borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center',
  },
  nodeBoxOrigin: { backgroundColor: BLUE_FILL, borderColor: BLUE },
  nodeIcon: { fontSize: 22, marginBottom: 4 },
  nodeLabel: { color: TEXT3, fontSize: 9, fontWeight: '600', textAlign: 'center' },
  // Nearby nodes
  nearbyCount: { color: TEXT, fontSize: 52, fontWeight: '900', textAlign: 'center', lineHeight: 60 },
  nearbyDesc: { color: TEXT2, fontSize: 12, textAlign: 'center' },
  // Mesh routing
  meshRoutingDesc: { color: TEXT2, fontSize: 12, lineHeight: 18, marginTop: 6, marginBottom: 10 },
  e2eBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  e2eIcon: { fontSize: 12 },
  e2eText: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  // Signal
  signalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  signalLabel: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  signalVal: { color: TEXT, fontSize: 12, fontWeight: '700' },
  barTrack: { height: 4, backgroundColor: BORDER, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: BLUE, borderRadius: 2 },
  // Propagation
  propList: { gap: 0 },
  propItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
  propIconBox: {
    width: 40, height: 40, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center',
  },
  propIcon: { fontSize: 16, fontWeight: '900' },
  propLine: {
    position: 'absolute', left: 19, top: 40, width: 2, height: 16,
    backgroundColor: BLUE,
  },
  propItemTitle: { color: TEXT, fontSize: 12, fontWeight: '800', marginBottom: 3 },
  propItemDesc: { color: TEXT2, fontSize: 11, lineHeight: 16 },
  propItemId: { color: TEXT3, fontSize: 10, marginTop: 3 },
  pendingDots: { flexDirection: 'row', gap: 4, marginTop: 4 },
  pendingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ORANGE },
});
