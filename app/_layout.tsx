import '../polyfills';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initSchema } from '../src/db/schema';
import { registerGatewayTask } from '../src/gateway/GatewaySync';
import { hasKeys, getPublicKey, deriveAddress } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';
import { useRouter } from 'expo-router';
import { bytesToHex } from '@noble/hashes/utils.js';

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    async function init() {
      initSchema();

      const keysExist = await hasKeys();

      try {
        await registerGatewayTask();
      } catch {
        // Gateway task registration failure is non-fatal
      }

      if (keysExist) {
        const pubKey = await getPublicKey();
        if (pubKey) {
          const address = deriveAddress(pubKey);
          useWalletStore.getState().setWallet(address, bytesToHex(pubKey));
        }
        router.replace('/(tabs)/wallet');
      } else {
        router.replace('/onboarding');
      }
    }

    init();
  }, []);

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pay" />
        <Stack.Screen name="receive" />
      </Stack>
    </SafeAreaProvider>
  );
}
