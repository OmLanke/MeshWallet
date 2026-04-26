import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Colors } from '../src/constants/colors';
import { useBump } from '../src/hooks/useBump';
import { startPairingMode, stopPairingMode } from '../src/ble/PairingService';

function PingRing({ delay = 0 }: { delay?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });
  const opacity = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 0.2, 0] });

  return (
    <Animated.View
      style={[styles.pingRing, { transform: [{ scale }], opacity }]}
      pointerEvents="none"
    />
  );
}

export default function BumpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { amount } = useLocalSearchParams<{ amount?: string }>();
  const displayAmount = amount && amount !== '0' ? amount : '0.00';
  const { bumpState, startListening, stopListening } = useBump();

  // Start bump detection + BLE pairing on mount
  useEffect(() => {
    startListening();
    startPairingMode((deviceId, walletAddress) => {
      stopListening();
      stopPairingMode();
      // Use wallet address from BLE manufacturer data; fall back to device UUID if unavailable
      const recipient = walletAddress ?? deviceId;
      if (amount && parseFloat(amount) > 0) {
        router.replace({ pathname: '/send/confirm', params: { amount, recipient } });
      } else {
        router.replace({ pathname: '/send', params: { mode: 'bump' } });
      }
    });
    return () => {
      stopListening();
      stopPairingMode();
    };
  }, []);

  // Sync icon rotation
  const spinAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(spinAnim, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true })
    ).start();
  }, []);
  const rotate = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 20 }]}>
      {/* Ambient glow */}
      <View style={styles.glowTeal} />
      <View style={styles.glowPurple} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color={Colors.onSurfaceVariant} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>BUMP HANDSHAKE</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Phone pair illustration */}
      <View style={styles.phonePair}>
        {/* Left phone — tilted left */}
        <View style={[styles.phoneWrap, { transform: [{ rotate: '-12deg' }] }]}>
          <View style={[styles.phone, { borderColor: Colors.primaryContainer }]}>
            <View style={styles.phoneNotch} />
            <View style={styles.phoneScreen}>
              <View style={[styles.screenLine, { backgroundColor: 'rgba(0,229,204,0.35)', width: 44 }]} />
              <View style={[styles.screenLine, { backgroundColor: 'rgba(255,255,255,0.07)', width: 30 }]} />
              <View style={[styles.screenLine, { backgroundColor: 'rgba(255,255,255,0.07)', width: 36 }]} />
            </View>
          </View>
          <View style={styles.phoneShadow} />
        </View>

        {/* Center sync icon */}
        <View style={styles.syncCenter}>
          <PingRing delay={0} />
          <PingRing delay={600} />
          <LinearGradient
            colors={[Colors.primary, Colors.primaryContainer]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.syncCircle}
          >
            <Animated.View style={{ transform: [{ rotate }] }}>
              <MaterialCommunityIcons name="sync" size={28} color={Colors.onPrimary} />
            </Animated.View>
          </LinearGradient>
        </View>

        {/* Right phone — tilted right */}
        <View style={[styles.phoneWrap, { transform: [{ rotate: '12deg' }] }]}>
          <View style={[styles.phone, { borderColor: Colors.white15 }]}>
            <View style={styles.phoneNotch} />
            <View style={styles.phoneScreen}>
              <View style={[styles.screenLine, { backgroundColor: 'rgba(201,191,255,0.25)', width: 44 }]} />
              <View style={[styles.screenLine, { backgroundColor: 'rgba(255,255,255,0.07)', width: 30 }]} />
              <View style={[styles.screenLine, { backgroundColor: 'rgba(255,255,255,0.07)', width: 36 }]} />
            </View>
          </View>
          <View style={[styles.phoneShadow, { backgroundColor: 'rgba(201,191,255,0.06)' }]} />
        </View>
      </View>

      {/* Heading */}
      <View style={styles.textBlock}>
        <Text style={styles.heading}>
          {bumpState === 'bumped' ? 'Bump detected!' : 'Bring phones together'}
        </Text>
        <Text style={styles.subheading}>
          {bumpState === 'bumped'
            ? 'Pairing with nearby device via BLE…'
            : 'Hold devices face-to-face and bump to initiate a secure BLE handshake'}
        </Text>
      </View>

      {/* Transaction glass card */}
      <BlurView intensity={20} tint="dark" style={styles.txCard}>
        <View style={styles.txCardBorder} />
        <View style={styles.txRow}>
          <View style={styles.txLeft}>
            <View style={styles.txIconBg}>
              <MaterialCommunityIcons name="lightning-bolt" size={18} color={Colors.primaryContainer} />
            </View>
            <View>
              <Text style={styles.txLabel}>PENDING TRANSACTION</Text>
              <Text style={styles.txDesc}>Outbound transfer • AES-256-GCM</Text>
            </View>
          </View>
          <View style={styles.txAmountBlock}>
            <Text style={styles.txAmount}>{displayAmount}</Text>
            <Text style={styles.txCurrency}>ETH</Text>
          </View>
        </View>
        <View style={styles.txDivider} />
        <View style={styles.txMeta}>
          <View style={styles.txMetaItem}>
            <Text style={styles.txMetaLabel}>TO</Text>
            <Text style={styles.txMetaValue}>0xa8...d2f</Text>
          </View>
          <View style={styles.txMetaItem}>
            <Text style={styles.txMetaLabel}>FEE</Text>
            <Text style={styles.txMetaValue}>~0.000042</Text>
          </View>
          <View style={styles.txMetaItem}>
            <Text style={styles.txMetaLabel}>NETWORK</Text>
            <Text style={styles.txMetaValue}>Sepolia</Text>
          </View>
        </View>
      </BlurView>

      {/* Cancel */}
      <TouchableOpacity
        onPress={() => router.back()}
        activeOpacity={0.7}
        style={styles.cancelBtn}
      >
        <Text style={styles.cancelText}>Cancel Session</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, alignItems: 'center' },

  glowTeal: { position: 'absolute', top: '5%', left: '-10%', width: '70%', height: '40%', borderRadius: 9999, backgroundColor: Colors.primaryContainer, opacity: 0.05 },
  glowPurple: { position: 'absolute', bottom: '10%', right: '-10%', width: '70%', height: '40%', borderRadius: 9999, backgroundColor: Colors.secondary, opacity: 0.04 },

  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  closeBtn: { width: 40, height: 40, borderRadius: 9999, backgroundColor: Colors.surfaceContainerHighest, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },

  phonePair: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 0, width: '100%', paddingHorizontal: 24 },

  phoneWrap: { alignItems: 'center' },
  phone: { width: 80, height: 140, borderRadius: 18, borderWidth: 2, backgroundColor: Colors.surfaceContainerHigh, overflow: 'hidden', padding: 8 },
  phoneNotch: { width: 28, height: 6, borderRadius: 3, backgroundColor: Colors.surfaceContainerHighest, alignSelf: 'center', marginBottom: 10 },
  phoneScreen: { flex: 1, gap: 6, paddingTop: 4 },
  screenLine: { height: 6, borderRadius: 3 },
  phoneShadow: { width: 60, height: 8, borderRadius: 9999, backgroundColor: 'rgba(0,229,204,0.08)', marginTop: 4 },

  syncCenter: { alignItems: 'center', justifyContent: 'center', marginHorizontal: -10, zIndex: 10 },
  pingRing: { position: 'absolute', width: 72, height: 72, borderRadius: 36, borderWidth: 1.5, borderColor: Colors.primaryContainer },
  syncCircle: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20, elevation: 12 },

  textBlock: { alignItems: 'center', gap: 8, marginTop: 28, paddingHorizontal: 32 },
  heading: { fontSize: 22, fontWeight: '700', color: Colors.onSurface, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold', textAlign: 'center' },
  subheading: { fontSize: 13, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 20, fontFamily: 'Inter_400Regular' },

  txCard: { width: '100%', maxWidth: 380, marginHorizontal: 20, marginTop: 28, borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(31,31,37,0.7)' },
  txCardBorder: { ...StyleSheet.absoluteFillObject, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15 },
  txRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, gap: 12 },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  txIconBg: { width: 40, height: 40, borderRadius: 9999, backgroundColor: 'rgba(0,229,204,0.1)', alignItems: 'center', justifyContent: 'center' },
  txLabel: { fontSize: 10, fontWeight: '700', color: Colors.onSurface, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  txDesc: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', marginTop: 2 },
  txAmountBlock: { alignItems: 'flex-end' },
  txAmount: { fontSize: 22, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  txCurrency: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_500Medium' },
  txDivider: { height: 1, backgroundColor: Colors.white5, marginHorizontal: 16 },
  txMeta: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 0 },
  txMetaItem: { flex: 1, alignItems: 'center', gap: 3 },
  txMetaLabel: { fontSize: 8, color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'Inter_400Regular', opacity: 0.6 },
  txMetaValue: { fontSize: 11, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },

  cancelBtn: { marginTop: 20, paddingHorizontal: 32, paddingVertical: 14 },
  cancelText: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'Inter_500Medium', letterSpacing: 0.3 },
});
