import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function TabIcon({ label }: { label: string }) {
  return <Text style={{ color: '#00FF41', fontFamily: 'monospace', fontSize: 10 }}>{label}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#000', borderTopColor: '#00FF41', borderTopWidth: 1 },
        tabBarActiveTintColor: '#00FF41',
        tabBarInactiveTintColor: '#007A1F',
        tabBarLabelStyle: { fontFamily: 'monospace', fontSize: 10 },
      }}
    >
      <Tabs.Screen
        name="wallet"
        options={{ title: 'WALLET', tabBarIcon: () => <TabIcon label="◈" /> }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'HISTORY', tabBarIcon: () => <TabIcon label="◷" /> }}
      />
      <Tabs.Screen
        name="mesh"
        options={{ title: 'MESH', tabBarIcon: () => <TabIcon label="✦" /> }}
      />
    </Tabs>
  );
}
