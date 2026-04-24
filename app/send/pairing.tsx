import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { AmbienceLayer } from '../../src/components/AmbienceLayer';
import { startPairingMode, stopPairingMode } from '../../src/ble/PairingService';

const RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function PairingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { amount } = useLocalSearchParams<{ amount: string }>();
  const [progress, setProgress] = useState(0);
  const [pairingStatus, setPairingStatus] = useState<'scanning' | 'found' | 'timeout'>('scanning');

  useEffect(() => {
    let cancelled = false;
    // Animate the progress ring to show activity
    let val = 0;
    const interval = setInterval(() => {
      val = Math.min(val + 0.5, 95);
      if (!cancelled) setProgress(Math.round(val));
    }, 80);

    startPairingMode((deviceId, _peerName) => {
      if (cancelled) return;
      clearInterval(interval);
      setProgress(100);
      setPairingStatus('found');
      setTimeout(() => {
        router.push({ pathname: '/send/confirm', params: { amount, recipient: deviceId } });
      }, 400);
    });

    // Timeout after 30s
    const timeout = setTimeout(() => {
      if (cancelled) return;
      clearInterval(interval);
      setPairingStatus('timeout');
      stopPairingMode();
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      clearTimeout(timeout);
      stopPairingMode();
    };
  }, []);

  const strokeDash = CIRCUMFERENCE * (1 - progress / 100);

  // Dots animation
  const dotsAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(dotsAnim, { toValue: 3, duration: 1200, easing: Easing.linear, useNativeDriver: false })
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AmbienceLayer variant="send" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transfer</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.body}>
        {/* Progress arc */}
        <View style={styles.arcWrapper}>
          <Svg width={220} height={220} viewBox="0 0 220 220">
            {/* Background track */}
            <Circle
              cx={110} cy={110} r={RADIUS}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={8}
              fill="none"
            />
            {/* Progress fill */}
            <Circle
              cx={110} cy={110} r={RADIUS}
              stroke={Colors.primaryContainer}
              strokeWidth={8}
              fill="none"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={strokeDash}
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
            />
          </Svg>

          {/* Center text */}
          <View style={styles.arcCenter}>
            <Text style={styles.progressPct}>{progress}%</Text>
            <Text style={styles.syncLabel}>
              {pairingStatus === 'found' ? 'PEER FOUND!' : pairingStatus === 'timeout' ? 'TIMED OUT' : 'SCANNING...'}
            </Text>
          </View>
        </View>

        {/* Phones */}
        <View style={styles.phonesRow}>
          <View style={styles.phoneBlock}>
            <View style={[styles.phone, { borderColor: Colors.primaryContainer }]}>
              <View style={styles.phoneScreen}>
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(0,229,204,0.3)', width: 40 }]} />
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(255,255,255,0.05)', width: 28 }]} />
              </View>
            </View>
            <Text style={styles.phoneLabel}>THIS DEVICE</Text>
          </View>

          <View style={styles.connectDashes}>
            {[0,1,2,3,4].map((i) => (
              <View key={i} style={styles.dash} />
            ))}
          </View>

          <View style={styles.phoneBlock}>
            <View style={[styles.phone, { borderColor: Colors.white15 }]}>
              <View style={styles.phoneScreen}>
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(201,191,255,0.2)', width: 40 }]} />
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(255,255,255,0.05)', width: 28 }]} />
              </View>
            </View>
            <Text style={[styles.phoneLabel, { color: Colors.onSurfaceVariant }]}>PEER DEVICE</Text>
          </View>
        </View>

        <Text style={styles.scanningText}>Scanning for kinetic signal</Text>

        {/* Address pill */}
        <View style={styles.addrPill}>
          <Text style={styles.addrText}>0x71...E8F1</Text>
          <Ionicons name="copy-outline" size={13} color={Colors.onSurfaceVariant} />
        </View>
      </View>

      {/* Abort / Retry */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        {pairingStatus === 'timeout' ? (
          <View style={{ gap: 12 }}>
            <Text style={{ textAlign: 'center', color: Colors.error, fontSize: 13, fontFamily: 'Inter_400Regular' }}>
              No peer found within 30 seconds
            </Text>
            <TouchableOpacity onPress={() => router.replace('/(tabs)/wallet')} style={styles.abortBtn}>
              <Text style={styles.abortText}>GO BACK</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => router.replace('/(tabs)/wallet')} style={styles.abortBtn}>
            <Text style={styles.abortText}>ABORT TRANSACTION</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingHorizontal: 24 },
  arcWrapper: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  arcCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 4 },
  progressPct: { fontSize: 48, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  syncLabel: { fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  phonesRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  phoneBlock: { alignItems: 'center', gap: 8 },
  phone: { width: 64, height: 110, borderRadius: 14, borderWidth: 2, backgroundColor: Colors.surfaceContainerHighest, padding: 6, overflow: 'hidden' },
  phoneScreen: { flex: 1, backgroundColor: Colors.surfaceContainerLowest, borderRadius: 10, padding: 8, gap: 6, alignItems: 'flex-start', paddingTop: 16 },
  phoneLine: { height: 5, borderRadius: 3 },
  phoneLabel: { fontSize: 9, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  connectDashes: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dash: { width: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(0,229,204,0.3)' },
  scanningText: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', letterSpacing: 0.5 },
  addrPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, backgroundColor: Colors.surfaceContainer, borderWidth: 1, borderColor: Colors.white15 },
  addrText: { fontSize: 12, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  footer: { paddingHorizontal: 24, paddingTop: 8 },
  abortBtn: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: Colors.white15, alignItems: 'center', justifyContent: 'center' },
  abortText: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
});
