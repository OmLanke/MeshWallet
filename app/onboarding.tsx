import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { generateAndStoreKeyPair } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';
import { Colors, Fonts, Radius, Spacing } from '../constants/design';

export default function Onboarding() {
  const router = useRouter();
  const setWallet = useWalletStore(s => s.setWallet);
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  async function handleCreate() {
    setLoading(true);
    try {
      const { address: addr, publicKey } = await generateAndStoreKeyPair();
      await SecureStore.setItemAsync('onboarding_complete', 'true');
      setWallet(addr, publicKey);
      setAddress(addr);
      setTimeout(() => router.replace('/(tabs)/wallet'), 1500);
    } catch {
      Alert.alert('Error', 'Failed to generate wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const features = [
    { icon: 'lock-closed' as const, title: 'AES-256-GCM', desc: 'Military-grade encryption' },
    { icon: 'radio' as const, title: 'MESH RELAY', desc: 'Offline transaction broadcast' },
    { icon: 'shield-checkmark' as const, title: 'AIR-GAPPED', desc: 'Zero server dependency' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerSignal}>((•))</Text>
        <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroIconBox}>
          <Ionicons name="radio" size={34} color={Colors.blueLight} />
        </View>
        <Text style={styles.heroOver}>PROTOCOL STANDBY</Text>
        <Text style={styles.heroTitle}>Secure{'\n'}Vault Setup</Text>
        <Text style={styles.heroDesc}>
          Air-gapped wallet with mesh relay technology.{'\n'}Your keys never leave this device.
        </Text>
      </View>

      {/* Features */}
      <View style={styles.featuresCard}>
        {features.map((f, i) => (
          <View key={f.title}>
            {i > 0 && <View style={styles.featureSep} />}
            <View style={styles.featureRow}>
              <View style={styles.featureIconBox}>
                <Ionicons name={f.icon} size={20} color={Colors.blueLight} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Address success state */}
      {address && (
        <View style={styles.addressCard}>
          <Text style={styles.addressLabel}>MASTER KEY SECURED</Text>
          <Text style={styles.addressValue}>{address.slice(0, 10)}…{address.slice(-4)}</Text>
          <Text style={styles.addressNote}>Keys generated on-device. Never transmitted.</Text>
        </View>
      )}

      {/* CTA */}
      {!address && (
        <TouchableOpacity
          style={[styles.createBtn, loading && { opacity: 0.6 }]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={Colors.textPrimary} />
            : <>
                <Ionicons name="flash" size={16} color={Colors.textPrimary} />
                <Text style={styles.createBtnText}>INITIALIZE VAULT</Text>
              </>
          }
        </TouchableOpacity>
      )}

      <Text style={styles.disclaimer}>
        ENCRYPTION: AES-256  •  NO SIGNAL MODE: ON  •  LOCAL ONLY
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: Spacing.lg },

  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 14 },
  headerSignal: { color: Colors.blueLight, ...Fonts.labelMd },
  headerTitle: { color: Colors.textPrimary, ...Fonts.headlineSm, letterSpacing: 1.5 },

  hero: { alignItems: 'center', paddingVertical: 28 },
  heroIconBox: {
    width: 80, height: 80, backgroundColor: Colors.card2,
    borderRadius: Radius.xl, justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  heroOver: { ...Fonts.labelMd, color: Colors.blueLight, marginBottom: 8 },
  heroTitle: {
    color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 36, lineHeight: 42, textAlign: 'center', marginBottom: 12,
  },
  heroDesc: { ...Fonts.bodyMd, color: Colors.textSecondary, textAlign: 'center' },

  featuresCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 4, marginBottom: 24,
  },
  featureSep: { height: 1, backgroundColor: Colors.card2 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  featureIconBox: {
    width: 44, height: 44, backgroundColor: Colors.card2,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
  },
  featureTitle: { color: Colors.textPrimary, ...Fonts.titleLg, marginBottom: 2 },
  featureDesc: { ...Fonts.bodySm, color: Colors.textTertiary },

  addressCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.green,
    padding: 16, marginBottom: 16, alignItems: 'center',
  },
  addressLabel: { ...Fonts.labelMd, color: Colors.green, marginBottom: 8 },
  addressValue: { color: Colors.textPrimary, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 16, marginBottom: 6 },
  addressNote: { ...Fonts.bodySm, color: Colors.textSecondary, textAlign: 'center' },

  createBtn: {
    backgroundColor: Colors.blue, borderRadius: Radius.md,
    paddingVertical: 16, alignItems: 'center', marginBottom: 16,
    flexDirection: 'row', justifyContent: 'center', gap: 8,
  },
  createBtnText: { color: Colors.textPrimary, ...Fonts.labelMd, fontSize: 14 },

  disclaimer: { ...Fonts.labelSm, color: Colors.textTertiary, textAlign: 'center' },
});
