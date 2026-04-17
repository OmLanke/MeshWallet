import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/colors';
import { AmbienceLayer } from '../src/components/AmbienceLayer';
import { useWallet } from '../src/context/WalletContext';

export default function MasterKeyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address, displayAddress, balance } = useWallet();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AmbienceLayer />

      {/* Header */}
      <View style={styles.header}>
        <MaterialCommunityIcons name="shield-account" size={22} color={Colors.primaryContainer} />
        <Text style={styles.headerTitle}>MEINKAMPF</Text>
      </View>

      <View style={styles.center}>
        {/* Verified icon */}
        <View style={styles.iconWrapper}>
          <View style={styles.iconGlow} />
          <View style={styles.iconCircle}>
            <Ionicons name="checkmark-circle" size={56} color={Colors.primaryContainer} />
          </View>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>VAULT ACTIVE</Text>
            <Text style={styles.cardSubtitle}>MASTER KEY SECURED</Text>
          </View>

          {/* Key display */}
          <View style={styles.keyContainer}>
            <View style={styles.keyRow}>
              <Text style={styles.keyLabel}>System Identifier</Text>
              <Ionicons name="lock-closed" size={14} color={Colors.primaryContainer} />
            </View>
            <View style={styles.keyValueRow}>
              <View style={styles.fingerprintBg}>
                <MaterialCommunityIcons name="fingerprint" size={22} color={Colors.primaryContainer} />
              </View>
              <Text style={styles.keyValue}>{displayAddress || '0x···'}</Text>
            </View>
            <View style={styles.authRow}>
              <Ionicons name="checkmark-circle" size={12} color={Colors.primaryContainer} />
              <Text style={styles.authText}>WALLET CONNECTED • SEPOLIA</Text>
            </View>
            {balance !== '0.000000' && (
              <Text style={styles.balanceHint}>{balance} ETH</Text>
            )}
          </View>

          <Text style={styles.description}>
            Your decentralized core is now encrypted. All assets and communication logs are under
            the protection of the primary MEINKAMPF protocol.
          </Text>
        </View>

        {/* CTAs */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.replace('/(tabs)/wallet')}
          style={styles.ctaBtn}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>GO TO DASHBOARD</Text>
            <Ionicons name="arrow-forward" size={16} color={Colors.onPrimary} />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.secondaryLink}>Review Security Protocol</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,229,204,0.12)',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primaryContainer,
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    flex: 1,
  },
  headerSub: {
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    fontFamily: 'Inter_400Regular',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 24,
  },
  iconWrapper: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    backgroundColor: Colors.primaryContainer,
    opacity: 0.12,
    transform: [{ scale: 1.4 }],
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 9999,
    backgroundColor: Colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: 'rgba(0,229,204,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.white15,
    padding: 24,
    gap: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: {
    alignItems: 'center',
    gap: 4,
  },
  cardTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.onSurface,
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  cardSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontFamily: 'Inter_500Medium',
  },
  keyContainer: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.white10,
    padding: 16,
    gap: 10,
  },
  keyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keyLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.primaryContainer,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  keyValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fingerprintBg: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(0,229,204,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyValue: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.onSurface,
    letterSpacing: 2,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  authRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.primaryContainer,
    opacity: 0.8,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  description: {
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
    fontFamily: 'Inter_400Regular',
  },
  ctaBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  ctaGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
  },
  ctaText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.onPrimary,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  balanceHint: {
    fontSize: 13,
    color: Colors.primaryContainer,
    fontFamily: 'SpaceGrotesk_500Medium',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  secondaryLink: {
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: 'Inter_400Regular',
    paddingVertical: 8,
  },
});
