import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { generateAndStoreKeyPair } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const ORANGE = '#F59E0B';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';
const GREEN = '#10B981';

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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerIcon}>((•))</Text>
        <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroIconBox}>
          <Text style={styles.heroIcon}>((•))</Text>
        </View>
        <Text style={styles.heroSubLabel}>PROTOCOL STANDBY</Text>
        <Text style={styles.heroTitle}>Secure{'\n'}Vault Setup</Text>
        <Text style={styles.heroDesc}>
          Air-gapped wallet with mesh relay technology.{'\n'}Your keys never leave this device.
        </Text>
      </View>

      {/* Features */}
      <View style={styles.featuresCard}>
        {[
          { icon: '🔐', title: 'AES-256-GCM', desc: 'Military-grade encryption' },
          { icon: '📡', title: 'MESH RELAY', desc: 'Offline transaction broadcast' },
          { icon: '🛡', title: 'AIR-GAPPED', desc: 'Zero server dependency' },
        ].map((f) => (
          <View key={f.title} style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Text style={{ fontSize: 18 }}>{f.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Address success state */}
      {address && (
        <View style={styles.addressCard}>
          <Text style={styles.addressLabel}>MASTER KEY SECURED</Text>
          <Text style={styles.addressValue}>{address.slice(0, 10)}...{address.slice(-4)}</Text>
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
            ? <ActivityIndicator color={TEXT} />
            : <Text style={styles.createBtnText}>⚡  INITIALIZE VAULT</Text>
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
  safe: { flex: 1, backgroundColor: BG, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
  headerIcon: { color: BLUE, fontSize: 14, fontWeight: '700' },
  headerTitle: { color: TEXT, fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },
  hero: { alignItems: 'center', paddingVertical: 32 },
  heroIconBox: {
    width: 80, height: 80, backgroundColor: CARD2,
    borderRadius: 20, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: BORDER, marginBottom: 16,
  },
  heroIcon: { color: BLUE, fontSize: 22, fontWeight: '700' },
  heroSubLabel: { color: BLUE, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  heroTitle: { color: TEXT, fontSize: 36, fontWeight: '900', textAlign: 'center', lineHeight: 42, marginBottom: 12 },
  heroDesc: { color: TEXT2, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  featuresCard: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    padding: 4, marginBottom: 24,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  featureIcon: {
    width: 44, height: 44, backgroundColor: CARD2,
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  featureTitle: { color: TEXT, fontSize: 13, fontWeight: '700', marginBottom: 2 },
  featureDesc: { color: TEXT3, fontSize: 11 },
  addressCard: {
    backgroundColor: CARD, borderRadius: 12, borderWidth: 1,
    borderColor: GREEN, padding: 16, marginBottom: 16, alignItems: 'center',
  },
  addressLabel: { color: GREEN, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  addressValue: { color: TEXT, fontSize: 16, fontWeight: '800', marginBottom: 6 },
  addressNote: { color: TEXT2, fontSize: 11, textAlign: 'center' },
  createBtn: {
    backgroundColor: BLUE, borderRadius: 10,
    paddingVertical: 16, alignItems: 'center', marginBottom: 16,
  },
  createBtnText: { color: TEXT, fontSize: 14, fontWeight: '800', letterSpacing: 2 },
  disclaimer: { color: TEXT3, fontSize: 9, textAlign: 'center', letterSpacing: 0.5 },
});
