import '../polyfills'; // Must be first import

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_300Light,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, LogBox, View } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { initSchema } from '../src/db/schema';
import { registerGatewayTask, flushPendingToGateway } from '../src/gateway/GatewaySync';
import { hasKeys, getPublicKey, deriveAddress } from '../src/crypto/KeyManager';
import { useWalletStore } from '../src/store/walletStore';
import { bytesToHex } from '@noble/hashes/utils';
import '../global.css';

LogBox.ignoreAllLogs();
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_300Light,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;

    async function init() {
      try {
        initSchema();
      } catch {
        // Schema init failure is non-fatal if tables already exist
      }

      try {
        await registerGatewayTask();
      } catch {
        // Task registration failure is non-fatal
      }

      // Flush pending when connectivity becomes available
      const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
        if (state.isConnected) {
          flushPendingToGateway().catch(() => {});
        }
      });

      const keysExist = await hasKeys();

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

      SplashScreen.hideAsync();

      return () => unsubscribe();
    }

    init();
  }, [fontsLoaded, router]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0A0F', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#00E5CC" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#0A0A0F" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0A0A0F' } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="send" />
        <Stack.Screen name="receive" options={{ presentation: 'modal' }} />
        <Stack.Screen name="bump" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="transaction/[id]" />
        <Stack.Screen name="ledger" options={{ presentation: 'card' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
