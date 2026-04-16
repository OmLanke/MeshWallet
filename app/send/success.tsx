import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { PulsingDot } from '../../src/components/PulsingDot';

export default function SuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const t = setTimeout(() => router.replace('/(tabs)/wallet'), 2500);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Background glow */}
      <View style={styles.glowTeal} />
      <View style={styles.glowPurple} />

      <View style={styles.center}>
        {/* Check icon */}
        <View style={styles.checkWrapper}>
          <View style={styles.checkGlow} />
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={48} color={Colors.onPrimary} />
          </View>
        </View>

        <Text style={styles.title}>TRANSACTION{'\n'}QUEUED</Text>
        <Text style={styles.subtitle}>Packet entering mesh relay network</Text>

        {/* Badge */}
        <View style={styles.meshBadge}>
          <PulsingDot color="#22c55e" size={8} />
          <Text style={styles.meshBadgeText}>MESH RELAY ACTIVE</Text>
        </View>

        {/* Footer info */}
        <View style={styles.footer}>
          <Text style={styles.footerLine}>NODE ID: 0x82...F9A2</Text>
          <Text style={styles.footerLine}>RELAY LATENCY: 12ms</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  glowTeal: { position: 'absolute', top: '20%', left: '10%', width: '50%', height: '30%', borderRadius: 9999, backgroundColor: Colors.primaryContainer, opacity: 0.06 },
  glowPurple: { position: 'absolute', bottom: '15%', right: '5%', width: '60%', height: '40%', borderRadius: 9999, backgroundColor: Colors.secondary, opacity: 0.05 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 32 },
  checkWrapper: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  checkGlow: { ...StyleSheet.absoluteFillObject, borderRadius: 9999, backgroundColor: '#22c55e', opacity: 0.15, transform: [{ scale: 1.3 }] },
  checkCircle: { width: 100, height: 100, borderRadius: 9999, backgroundColor: '#22c55e', alignItems: 'center', justifyContent: 'center', shadowColor: '#22c55e', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 24, elevation: 12 },
  title: { fontSize: 40, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1, textAlign: 'center', fontFamily: 'SpaceGrotesk_700Bold' },
  subtitle: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  meshBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 9999, backgroundColor: 'rgba(34,197,94,0.12)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.2)' },
  meshBadgeText: { fontSize: 11, fontWeight: '700', color: '#22c55e', letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  footer: { marginTop: 16, alignItems: 'center', gap: 4, opacity: 0.3 },
  footerLine: { fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 1, fontFamily: 'Inter_400Regular' },
});
