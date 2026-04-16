import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, G, Line, Svg } from 'react-native-svg';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';
import { PulsingDot } from '../../src/components/PulsingDot';

const NODES = [
  { id: 'A82', x: 35, y: 40, label: 'Node_A82', latency: '0.2ms', size: 6 },
  { id: 'K91', x: 70, y: 25, label: 'Node_K91', latency: '1.4ms', size: 6 },
  { id: 'V2', x: 25, y: 75, label: 'Edge_V2', latency: '12.8ms', size: 4 },
  { id: 'IX', x: 80, y: 65, label: 'Identity_X', latency: 'Active', size: 6 },
];

const TRAFFIC = [
  { icon: 'dns', name: 'Node_A82', desc: 'Packet relay success', latency: '0.2ms', pct: 100, color: Colors.primaryContainer },
  { icon: 'at', name: 'Identity_X', desc: 'Signature verified', latency: 'Stable', pct: 65, color: Colors.tertiaryFixedDim },
  { icon: 'router', name: 'Edge_V2', desc: 'Encrypted tunnel', latency: '12.8ms', pct: 30, color: '#FF4B4B' },
];

export default function NetworkScreen() {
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
            <Text style={styles.heroLabel}>SYSTEM STATUS: OPERATIONAL</Text>
            <Text style={styles.heroTitle}>Mesh Network</Text>
          </View>
          <View style={styles.heroBadges}>
            <View style={styles.heroBadge}>
              <PulsingDot color={Colors.primary} size={8} />
              <Text style={styles.heroBadgeText}>SECURE LINK</Text>
            </View>
            <View style={styles.heroBadge}>
              <MaterialCommunityIcons name="hub" size={14} color={Colors.onSurfaceVariant} />
              <Text style={styles.heroBadgeText}>14 NODES ACTIVE</Text>
            </View>
          </View>
        </View>

        {/* Radar visualization */}
        <GhostCard variant="lowest" style={styles.radarCard}>
          <View style={styles.radarInner}>
            {/* Concentric rings */}
            <View style={[styles.ring, { width: 80, height: 80 }]} />
            <View style={[styles.ring, { width: 160, height: 160 }]} />
            <View style={[styles.ring, { width: 240, height: 240 }]} />
            <View style={[styles.ring, { width: 300, height: 300 }]} />

            {/* Central device */}
            <View style={styles.centralDevice}>
              <View style={styles.centralGlow} />
              <View style={styles.centralCircle}>
                <Ionicons name="phone-portrait-outline" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.centralLabel}>THIS DEVICE</Text>
            </View>

            {/* Peer dots — positioned as percentage of 300px radar */}
            {NODES.map((node) => (
              <View
                key={node.id}
                style={[
                  styles.peerDot,
                  { left: `${node.x}%`, top: `${node.y}%` },
                ]}
              >
                <PulsingDot color={Colors.primary} size={node.size} />
              </View>
            ))}

            {/* Labels */}
            <View style={styles.radarBottom}>
              <Text style={styles.gatewayLabel}>Current Gateway</Text>
              <Text style={styles.gatewayValue}>Berlin_Mesh_Sector_7</Text>
            </View>

            <TouchableOpacity style={styles.rescanBtn}>
              <Ionicons name="refresh" size={14} color={Colors.onSurface} />
              <Text style={styles.rescanText}>RESCAN NODES</Text>
            </TouchableOpacity>
          </View>
        </GhostCard>

        {/* Stats cards */}
        <View style={styles.statsRow}>
          {/* Relay strength */}
          <GhostCard style={[styles.statCard, { flex: 1.4 }]}>
            <View style={styles.statCardInner}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardLabel}>RELAY STRENGTH</Text>
                <Ionicons name="cellular" size={18} color={Colors.primary} />
              </View>
              <View style={styles.statValueRow}>
                <Text style={styles.statBigValue}>98.4</Text>
                <Text style={styles.statUnit}>dBm</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: '98.4%' }]} />
              </View>
            </View>
          </GhostCard>

          {/* Encryption */}
          <GhostCard style={{ flex: 1 }}>
            <View style={styles.statCardInner}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardLabel}>ENCRYPTION</Text>
                <Ionicons name="lock-closed" size={16} color={Colors.primary} />
              </View>
              <Text style={styles.encryptionValue}>AES-256-GCM</Text>
              <Text style={styles.encryptionSub}>Post-Quantum Enabled</Text>
            </View>
          </GhostCard>
        </View>

        {/* Recent Traffic */}
        <GhostCard variant="low">
          <View style={styles.trafficInner}>
            <Text style={styles.trafficTitle}>RECENT TRAFFIC</Text>
            {TRAFFIC.map((t) => (
              <View key={t.name} style={styles.trafficRow}>
                <View style={styles.trafficIconBg}>
                  <MaterialCommunityIcons name={t.icon as any} size={16} color={Colors.onSurfaceVariant} />
                </View>
                <View style={styles.trafficInfo}>
                  <Text style={styles.trafficName}>{t.name}</Text>
                  <Text style={styles.trafficDesc}>{t.desc}</Text>
                </View>
                <View style={styles.trafficRight}>
                  <Text style={styles.trafficLatency}>{t.latency}</Text>
                  <View style={styles.trafficBar}>
                    <View style={[styles.trafficFill, { width: `${t.pct}%`, backgroundColor: t.color }]} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </GhostCard>

        {/* Stats grid */}
        <View style={styles.metricsGrid}>
          {[
            { label: 'PACKET LOSS', value: '0.002%', icon: 'earth' },
            { label: 'THROUGHPUT', value: '84.1 MB/s', icon: 'speedometer' },
            { label: 'UPTIME', value: '99.9%', icon: 'time' },
            { label: 'PEER DISCOVERY', value: 'Enabled', icon: 'hardware-chip' },
          ].map((m) => (
            <GhostCard key={m.label} variant="lowest" style={styles.metricCard}>
              <View style={styles.metricInner}>
                <Text style={styles.metricLabel}>{m.label}</Text>
                <Text style={styles.metricValue}>{m.value}</Text>
              </View>
            </GhostCard>
          ))}
        </View>
      </ScrollView>

      <BottomNav activeTab="network" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 20, gap: 16 },
  hero: { gap: 12 },
  heroLabel: { fontSize: 10, color: Colors.primary, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  heroTitle: { fontSize: 36, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1, fontFamily: 'SpaceGrotesk_700Bold' },
  heroBadges: { flexDirection: 'row', gap: 10 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: Colors.white5 },
  heroBadgeText: { fontSize: 11, fontWeight: '600', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  radarCard: { height: 300 },
  radarInner: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  ring: { position: 'absolute', borderRadius: 9999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  centralDevice: { alignItems: 'center', gap: 6, zIndex: 10 },
  centralGlow: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.primaryContainer, opacity: 0.15, borderRadius: 9999, transform: [{ scale: 3 }] },
  centralCircle: { width: 52, height: 52, borderRadius: 9999, backgroundColor: Colors.surfaceContainerHighest, borderWidth: 1, borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
  centralLabel: { fontSize: 9, fontWeight: '700', color: Colors.primary, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  peerDot: { position: 'absolute' },
  radarBottom: { position: 'absolute', bottom: 16, left: 16 },
  gatewayLabel: { fontSize: 10, color: Colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Inter_400Regular' },
  gatewayValue: { fontSize: 16, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  rescanBtn: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(42,41,47,0.80)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.white10 },
  rescanText: { fontSize: 10, fontWeight: '700', color: Colors.onSurface, letterSpacing: 1, fontFamily: 'SpaceGrotesk_700Bold' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: {},
  statCardInner: { padding: 16, gap: 10 },
  statCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statCardLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  statBigValue: { fontSize: 40, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  statUnit: { fontSize: 13, color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium' },
  progressTrack: { height: 3, backgroundColor: Colors.surfaceContainer, borderRadius: 9999, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primaryContainer },
  encryptionValue: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  encryptionSub: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  trafficInner: { padding: 16, gap: 16 },
  trafficTitle: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  trafficRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  trafficIconBg: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
  trafficInfo: { flex: 1 },
  trafficName: { fontSize: 13, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  trafficDesc: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  trafficRight: { alignItems: 'flex-end', gap: 4 },
  trafficLatency: { fontSize: 10, fontWeight: '700', color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium' },
  trafficBar: { width: 48, height: 3, backgroundColor: Colors.surfaceContainer, borderRadius: 9999, overflow: 'hidden' },
  trafficFill: { height: '100%', borderRadius: 9999 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricCard: { width: '47%' },
  metricInner: { padding: 16, gap: 6 },
  metricLabel: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  metricValue: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
});
