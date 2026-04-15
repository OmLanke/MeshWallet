import '../polyfills';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator } from 'react-native';
import { initSchema } from '../src/db/schema';
import { registerGatewayTask } from '../src/gateway/GatewaySync';
import { hasKeys, getPublicKey, deriveAddress } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';
import { useRouter } from 'expo-router';
import { bytesToHex } from '@noble/hashes/utils.js';
import {
  useFonts,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

export default function RootLayout() {
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;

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
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0E1A', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#3B82F6" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="receive" />
        <Stack.Screen name="ledger" options={{ presentation: 'card' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
