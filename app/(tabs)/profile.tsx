import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Colors } from '../../src/constants/colors';
import { BottomNav } from '../../src/components/BottomNav';
import { GhostCard } from '../../src/components/GhostCard';
import { Header } from '../../src/components/Header';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerH = insets.top + 56;
  const [meshRelay, setMeshRelay] = useState(true);
  const [autoSync, setAutoSync] = useState(true);

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerH + 16, paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>SETTINGS</Text>
        <Text style={styles.pageSubtitle}>Signal Architecture</Text>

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
              { label: 'ADDRESS', value: '0x71C...E8F1' },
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
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowInfo: { flex: 1, gap: 3 },
  rowTitle: { fontSize: 14, fontWeight: '600', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  rowDesc: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: Colors.white5 },
  infoLabel: { fontSize: 10, fontWeight: '700', color: Colors.outline, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_500Medium' },
  infoValue: { fontSize: 12, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
});
