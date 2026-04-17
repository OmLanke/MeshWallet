import 'react-native-get-random-values'; // ← must be first import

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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LogBox } from 'react-native';
import { WalletConnectModal } from '@walletconnect/modal-react-native';
import { WalletProvider } from '../src/context/WalletContext';
import { WC_PROJECT_ID } from '../src/constants/config';
import '../global.css';

LogBox.ignoreAllLogs();
SplashScreen.preventAutoHideAsync();

const WC_METADATA = {
  name: 'MeinKampf',
  description: 'Offline BLE Mesh Crypto Wallet',
  url: 'https://meinkampf.app',
  icons: ['https://avatars.githubusercontent.com/u/37784886'],
  redirect: {
    native: 'meinkampf://',
    universal: 'https://meinkampf.app',
  },
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_300Light,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <WalletProvider>
        <StatusBar style="light" backgroundColor="#0A0A0F" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0A0A0F' } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="master-key" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="send" />
          <Stack.Screen name="receive" options={{ presentation: 'modal' }} />
          <Stack.Screen name="bump" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="transaction/[id]" />
        </Stack>
        {/* WalletConnect modal — must be inside WalletProvider */}
        <WalletConnectModal
          projectId={WC_PROJECT_ID}
          providerMetadata={WC_METADATA}
        />
      </WalletProvider>
    </SafeAreaProvider>
  );
}
