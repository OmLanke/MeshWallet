import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { hasKeys } from '../src/crypto/KeyManager';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    hasKeys().then(has => {
      if (has) router.replace('/(tabs)/wallet');
      else router.replace('/onboarding');
    });
  }, []);

  return null;
}
