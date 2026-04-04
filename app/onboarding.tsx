import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { generateAndStoreKeyPair } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';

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
    } catch (e) {
      Alert.alert('Error', 'Failed to generate wallet. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>MK</Text>
        <Text style={styles.title}>MeinKampf</Text>
        <Text style={styles.tagline}>PAY WITHOUT SIGNAL.{'\n'}OWN WITHOUT SERVERS.</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.infoText}>
          {'> ENCRYPTION: AES_256'}
        </Text>
        <Text style={styles.infoText}>
          {'> NO_SIGNAL_MODE: ON'}
        </Text>
        <Text style={styles.infoText}>
          {'> LOCALHOST_ACTIVE'}
        </Text>
      </View>

      {address ? (
        <View style={styles.addressBox}>
          <Text style={styles.addressLabel}>MASTER_KEY_SECURED</Text>
          <Text style={styles.addressText}>
            {address.slice(0, 8)}...{address.slice(-4)}
          </Text>
          <Text style={styles.addressNote}>Your keys are generated on-device and never leave your phone.</Text>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.buttonText}>GENERATE WALLET →</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 24,
    justifyContent: 'center',
    gap: 32,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    color: '#00FF41',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 8,
    fontFamily: 'monospace',
  },
  title: {
    color: '#00FF41',
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 4,
  },
  tagline: {
    color: '#00FF41',
    fontSize: 12,
    textAlign: 'center',
    fontFamily: 'monospace',
    letterSpacing: 2,
    opacity: 0.8,
    marginTop: 8,
  },
  info: {
    gap: 4,
  },
  infoText: {
    color: '#00FF41',
    fontFamily: 'monospace',
    fontSize: 11,
    opacity: 0.7,
  },
  addressBox: {
    borderWidth: 1,
    borderColor: '#00FF41',
    padding: 16,
    gap: 8,
  },
  addressLabel: {
    color: '#00FF41',
    fontFamily: 'monospace',
    fontSize: 11,
    opacity: 0.7,
  },
  addressText: {
    color: '#00FF41',
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '700',
  },
  addressNote: {
    color: '#00FF41',
    fontFamily: 'monospace',
    fontSize: 10,
    opacity: 0.6,
  },
  button: {
    backgroundColor: '#00FF41',
    padding: 18,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#000',
    fontFamily: 'monospace',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 2,
  },
});
