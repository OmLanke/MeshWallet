import { Redirect } from 'expo-router';
import { useWalletConnectModal } from '@walletconnect/modal-react-native';

export default function Index() {
  const { isConnected } = useWalletConnectModal();
  return <Redirect href={isConnected ? '/(tabs)/wallet' : '/onboarding'} />;
}
