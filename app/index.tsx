import { Redirect } from 'expo-router';

export default function Index() {
  // _layout.tsx handles the actual redirect logic after init
  return <Redirect href="/onboarding" />;
}
