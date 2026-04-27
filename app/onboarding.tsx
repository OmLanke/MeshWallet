import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../src/constants/colors';
import { generateAndStoreKeyPair, hasKeys, getPublicKey, deriveAddress } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';
import { bytesToHex } from '@noble/hashes/utils';

function PingRing({ delay = 0, maxScale = 1.6 }: { delay?: number; maxScale?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: 9999,
          borderWidth: 1.5,
          borderColor: Colors.primaryContainer,
          opacity: anim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.6, 0.25, 0] }),
          transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, maxScale] }) }],
        },
      ]}
    />
  );
}

const CHIPS: { icon: string; label: string }[] = [
  { icon: 'lock-outline', label: 'AES-256-GCM ENCRYPTION' },
  { icon: 'access-point', label: 'BLE MESH RELAY' },
  { icon: 'shield-check-outline', label: 'AIR-GAPPED ZERO SERVER' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If user already has keys, skip onboarding
  useEffect(() => {
    hasKeys().then((exists) => {
      if (exists) {
        getPublicKey().then((pubKey) => {
          if (pubKey) {
            const address = deriveAddress(pubKey);
            useWalletStore.getState().setWallet(address, bytesToHex(pubKey));
          }
          router.replace('/(tabs)/wallet');
        });
      }
    });
  }, []);

  async function handleCreateWallet() {
    setLoading(true);
    setError(null);
    try {
      const { address, publicKey } = await generateAndStoreKeyPair();
      useWalletStore.getState().setWallet(address, publicKey);
      router.replace('/(tabs)/wallet');
    } catch (e) {
      setError('Failed to generate wallet. Please try again.');
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      {/* Ambient background blobs */}
      <View style={styles.blobTeal} />
      <View style={styles.blobPurple} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <MaterialCommunityIcons name="shield-account" size={22} color={Colors.primaryContainer} />
        <Text style={styles.headerTitle}>MESHWALLET</Text>
      </View>
      <View style={styles.headerLine} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 130 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Icon circle */}
        <View style={styles.iconWrapper}>
          <PingRing delay={0} maxScale={1.55} />
          <PingRing delay={700} maxScale={1.9} />
          <View style={styles.iconCircle}>
            <View style={styles.iconGlow} />
            <MaterialCommunityIcons name="shield-lock" size={80} color={Colors.primaryContainer} />
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>INITIALIZE VAULT</Text>
          <Text style={styles.subtitle}>
            Configure your secure local environment using military-grade cryptographic protocols.
          </Text>
        </View>

        {/* Feature chips */}
        <View style={styles.chips}>
          {CHIPS.map((chip) => (
            <View key={chip.label} style={styles.chip}>
              <View style={styles.chipAccent} />
              <View style={styles.chipIconBg}>
                <MaterialCommunityIcons name={chip.icon as any} size={20} color={Colors.onSurfaceVariant} />
              </View>
              <Text style={styles.chipLabel}>{chip.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleCreateWallet}
          disabled={loading}
          style={styles.ctaBtnWrapper}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaBtn}
          >
            {loading ? (
              <ActivityIndicator color={Colors.onPrimary} size="small" />
            ) : (
              <Text style={styles.ctaText}>CREATE MY WALLET</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        <Text style={styles.footerNote}>PRIVATE KEY STORED ON DEVICE ONLY • NEVER LEAVES DEVICE</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  blobTeal: {
    position: 'absolute', top: -60, left: -80,
    width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(0,229,204,0.07)',
  },
  blobPurple: {
    position: 'absolute', bottom: 100, right: -80,
    width: 280, height: 280, borderRadius: 140,
    backgroundColor: 'rgba(71,32,202,0.06)',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primaryContainer,
    letterSpacing: 0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    flex: 1,
  },
  headerLine: {
    height: 1,
    backgroundColor: 'rgba(0,229,204,0.12)',
  },

  scroll: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 24,
    gap: 32,
  },

  iconWrapper: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1.5,
    borderColor: 'rgba(0,229,204,0.35)',
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,229,204,0.1)',
    borderRadius: 85,
  },

  titleBlock: {
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.onSurface,
    letterSpacing: -0.5,
    textAlign: 'center',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  subtitle: {
    fontSize: 14,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
    fontFamily: 'Inter_400Regular',
  },

  chips: {
    width: '100%',
    gap: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.white15,
    overflow: 'hidden',
    paddingVertical: 14,
    paddingRight: 16,
    gap: 14,
  },
  chipAccent: {
    width: 4,
    alignSelf: 'stretch',
    backgroundColor: Colors.primaryContainer,
  },
  chipIconBg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: 'SpaceGrotesk_500Medium',
    flex: 1,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.background,
  },
  ctaBtnWrapper: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },
  ctaBtn: {
    width: '100%',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.onPrimary,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  errorText: {
    fontSize: 13,
    color: Colors.error,
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
  },
  footerNote: {
    fontSize: 9,
    color: Colors.outline,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: 'Inter_400Regular',
    opacity: 0.6,
    textAlign: 'center',
  },
});
