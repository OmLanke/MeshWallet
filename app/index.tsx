import { Redirect } from 'expo-router';

// Entry point — for now always go to onboarding.
// When wallet key management is wired up, check SecureStore here.
export default function Index() {
  return <Redirect href="/onboarding" />;
}
