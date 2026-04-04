import { useState } from 'react';
import { View, Text, Switch, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useMeshStore } from '../../src/store/meshStore';
import { useMesh } from '../../src/hooks/useMesh';

export default function MeshScreen() {
  const [relayEnabled, setRelayEnabled] = useState(false);
  const {
    relayBuffer,
    connectedPeers,
    isScanning,
    eventLog,
  } = useMeshStore();

  useMesh(relayEnabled);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>MESH{'\n'}NETWORK</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>STATUS:{'\n'}ENCRYPTED</Text>
        </View>
      </View>

      <Text style={styles.peerTopologyLabel}>★ PEER_TOPOLOGY_LIVE</Text>

      <View style={styles.relayToggleRow}>
        <View style={styles.relayToggleInfo}>
          <Text style={styles.relayToggleTitle}>RELAY MODE</Text>
          <Text style={styles.relayToggleSub}>
            Authorize automatic packet forwarding for unknown peers.
          </Text>
        </View>
        <Switch
          value={relayEnabled}
          onValueChange={setRelayEnabled}
          trackColor={{ false: '#222', true: '#00FF41' }}
          thumbColor={relayEnabled ? '#000' : '#007A1F'}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{connectedPeers.length}</Text>
          <Text style={styles.statLabel}>ACTIVE PEERS</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{relayBuffer.length}</Text>
          <Text style={styles.statLabel}>RELAY BUFFER</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>—</Text>
          <Text style={styles.statLabel}>PACKETS RELAYED</Text>
          <Text style={styles.statSubLabel}>LIFETIME_TTL</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{isScanning ? 'LIVE' : 'IDLE'}</Text>
          <Text style={styles.statLabel}>LAST SYNC</Text>
          <Text style={styles.statSubLabel}>GATEWAY_FLUSH_OK</Text>
        </View>
      </View>

      <View style={styles.logSection}>
        <View style={styles.logHeader}>
          <Text style={styles.logTitle}>EVENT_LOG::TERMINAL</Text>
          <View style={[styles.logDot, { backgroundColor: relayEnabled ? '#00FF41' : '#333' }]} />
          <View style={[styles.logDot, { backgroundColor: relayEnabled ? '#FFD700' : '#333' }]} />
          <View style={[styles.logDot, { backgroundColor: relayEnabled ? '#FF3333' : '#333' }]} />
        </View>
        <ScrollView style={styles.logScroll} showsVerticalScrollIndicator={false}>
          {eventLog.length === 0 ? (
            <Text style={styles.logLine}>{`> LISTENING FOR PEERS_`}</Text>
          ) : (
            eventLog.map((line, i) => (
              <Text key={i} style={styles.logLine}>{line}</Text>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 28, fontWeight: '900', letterSpacing: 2, lineHeight: 34 },
  statusBadge: { borderWidth: 1, borderColor: '#00FF41', padding: 10, alignItems: 'flex-end' },
  statusBadgeText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, textAlign: 'right', fontWeight: '700' },
  peerTopologyLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, opacity: 0.8 },
  relayToggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: '#007A1F', padding: 16,
  },
  relayToggleInfo: { flex: 1 },
  relayToggleTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 13, fontWeight: '700' },
  relayToggleSub: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statCard: {
    flex: 1, minWidth: '45%', borderWidth: 1, borderColor: '#007A1F',
    padding: 14, gap: 4,
  },
  statValue: { color: '#00FF41', fontFamily: 'monospace', fontSize: 24, fontWeight: '900' },
  statLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.7 },
  statSubLabel: { color: '#007A1F', fontFamily: 'monospace', fontSize: 9 },
  logSection: { flex: 1, borderWidth: 1, borderColor: '#007A1F' },
  logHeader: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 6, borderBottomWidth: 1, borderBottomColor: '#111' },
  logTitle: { flex: 1, color: '#00FF41', fontFamily: 'monospace', fontSize: 11, fontWeight: '700' },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logScroll: { flex: 1, padding: 10 },
  logLine: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, opacity: 0.85, marginBottom: 3 },
});
