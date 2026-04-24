import { RefreshControl, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';
import { PulsingDot } from '../../src/components/PulsingDot';
import { useMesh } from '../../src/hooks/useMesh';
import { useState } from 'react';

export default function NetworkScreen() {
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const { relayEnabled, toggleRelay, relayBufferCount, peerCount, events, isScanning } = useMesh();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const statusLabel = isScanning ? 'SCANNING' : relayEnabled ? 'RELAY ACTIVE' : 'OFFLINE';
  const statusColor = isScanning ? Colors.primary : relayEnabled ? Colors.primaryContainer : Colors.outline;

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryContainer} />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View>
            <Text style={[styles.heroLabel, { color: statusColor }]}>SYSTEM STATUS: {statusLabel}</Text>
            <Text style={styles.heroTitle}>Mesh Network</Text>
          </View>
          <View style={styles.heroBadges}>
            <View style={styles.heroBadge}>
              <PulsingDot color={isScanning ? Colors.primary : Colors.outline} size={8} />
              <Text style={styles.heroBadgeText}>{isScanning ? 'SCANNING' : 'IDLE'}</Text>
            </View>
            <View style={styles.heroBadge}>
              <MaterialCommunityIcons name="hub" size={14} color={Colors.onSurfaceVariant} />
              <Text style={styles.heroBadgeText}>{peerCount} PEERS ACTIVE</Text>
            </View>
          </View>
        </View>

        {/* Relay Toggle */}
        <GhostCard style={styles.relayCard}>
          <View style={styles.relayInner}>
            <View style={styles.relayIconBg}>
              <MaterialCommunityIcons name="router-wireless" size={24} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.relayTitle}>BLE Mesh Relay</Text>
              <Text style={styles.relaySub}>
                {relayEnabled
                  ? 'Forwarding packets to nearby devices'
                  : 'Enable to relay encrypted mesh packets'}
              </Text>
            </View>
            <Switch
              value={relayEnabled}
              onValueChange={toggleRelay}
              trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primary }}
              thumbColor={relayEnabled ? Colors.onPrimary : Colors.onSurfaceVariant}
            />
          </View>
        </GhostCard>

        {/* Stats */}
        <View style={styles.statsRow}>
          <GhostCard style={{ flex: 1 }}>
            <View style={styles.statCardInner}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardLabel}>RELAY BUFFER</Text>
                <Ionicons name="layers" size={16} color={Colors.primary} />
              </View>
              <Text style={styles.statBigValue}>{relayBufferCount}</Text>
              <Text style={styles.statUnit}>packets</Text>
            </View>
          </GhostCard>
          <GhostCard style={{ flex: 1 }}>
            <View style={styles.statCardInner}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardLabel}>PEERS NEARBY</Text>
                <Ionicons name="bluetooth" size={16} color={Colors.primary} />
              </View>
              <Text style={styles.statBigValue}>{peerCount}</Text>
              <Text style={styles.statUnit}>devices</Text>
            </View>
          </GhostCard>
          <GhostCard style={{ flex: 1 }}>
            <View style={styles.statCardInner}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardLabel}>ENCRYPTION</Text>
                <Ionicons name="lock-closed" size={16} color={Colors.primary} />
              </View>
              <Text style={styles.encryptionValue}>AES</Text>
              <Text style={styles.statUnit}>256-GCM</Text>
            </View>
          </GhostCard>
        </View>

        {/* Radar visualization */}
        <GhostCard variant="lowest" style={styles.radarCard}>
          <View style={styles.radarInner}>
            <View style={[styles.ring, { width: 80, height: 80 }]} />
            <View style={[styles.ring, { width: 160, height: 160 }]} />
            <View style={[styles.ring, { width: 240, height: 240 }]} />

            {/* Central device */}
            <View style={styles.centralDevice}>
              <View style={styles.centralGlow} />
              <View style={[styles.centralCircle, { borderColor: isScanning ? Colors.primary : Colors.outline }]}>
                <Ionicons name="phone-portrait-outline" size={22} color={isScanning ? Colors.primary : Colors.onSurfaceVariant} />
              </View>
              <Text style={styles.centralLabel}>THIS DEVICE</Text>
            </View>

            <View style={styles.radarBottom}>
              <Text style={styles.gatewayLabel}>Relay Mode</Text>
              <Text style={styles.gatewayValue}>{relayEnabled ? 'Active' : 'Inactive'} • {peerCount} Peers</Text>
            </View>

            <TouchableOpacity style={styles.rescanBtn} onPress={onRefresh}>
              <Ionicons name="refresh" size={14} color={Colors.onSurface} />
              <Text style={styles.rescanText}>REFRESH</Text>
            </TouchableOpacity>
          </View>
        </GhostCard>

        {/* Mesh event log */}
        <GhostCard variant="low">
          <View style={styles.trafficInner}>
            <Text style={styles.trafficTitle}>MESH EVENT LOG</Text>
            {events.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 24, gap: 8 }}>
                <MaterialCommunityIcons name="timeline-text-outline" size={32} color={Colors.outline} style={{ opacity: 0.5 }} />
                <Text style={styles.emptyText}>No mesh events yet</Text>
                <Text style={styles.emptySub}>Events will appear when the mesh relay is active</Text>
              </View>
            ) : (
              events.slice(0, 10).map((ev: import('../../src/store/meshStore').MeshEvent, i: number) => (
                <View key={i} style={styles.trafficRow}>
                  <View style={styles.trafficIconBg}>
                    <MaterialCommunityIcons
                      name={
                        ev.type === 'received' ? 'arrow-down' :
                        ev.type === 'forwarded' ? 'arrow-right' :
                        ev.type === 'gateway_sync' ? 'cloud-upload' : 'check-circle'
                      }
                      size={16}
                      color={Colors.onSurfaceVariant}
                    />
                  </View>
                  <View style={styles.trafficInfo}>
                    <Text style={styles.trafficName}>{ev.type.replace(/_/g, ' ').toUpperCase()}</Text>
                    <Text style={styles.trafficDesc}>{ev.message}</Text>
                  </View>
                  <Text style={styles.trafficLatency}>
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        </GhostCard>
      </ScrollView>

      <BottomNav activeTab="network" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 20, gap: 16 },
  hero: { gap: 12 },
  heroLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  heroTitle: { fontSize: 36, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1, fontFamily: 'SpaceGrotesk_700Bold' },
  heroBadges: { flexDirection: 'row', gap: 10 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: Colors.white5 },
  heroBadgeText: { fontSize: 11, fontWeight: '600', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  relayCard: {},
  relayInner: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  relayIconBg: { width: 44, height: 44, borderRadius: 10, backgroundColor: 'rgba(113,255,232,0.10)', alignItems: 'center', justifyContent: 'center' },
  relayTitle: { fontSize: 16, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  relaySub: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCardInner: { padding: 12, gap: 4 },
  statCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  statCardLabel: { fontSize: 8, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  statBigValue: { fontSize: 28, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  statUnit: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  encryptionValue: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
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
  trafficInner: { padding: 16, gap: 16 },
  trafficTitle: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  trafficRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  trafficIconBg: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
  trafficInfo: { flex: 1 },
  trafficName: { fontSize: 13, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  trafficDesc: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  trafficLatency: { fontSize: 10, fontWeight: '700', color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_500Medium' },
  emptyText: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'SpaceGrotesk_700Bold' },
  emptySub: { fontSize: 11, color: Colors.outline, fontFamily: 'Inter_400Regular', textAlign: 'center' },
});
