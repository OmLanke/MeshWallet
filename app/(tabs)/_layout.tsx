import { Tabs } from 'expo-router';
import { Text, View } from 'react-native';

const BG = '#0A0E1A';
const BLUE = '#3B82F6';
const TEXT3 = '#475569';
const BORDER = '#1E2D45';

function TabIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 20, color: focused ? BLUE : TEXT3, lineHeight: 24 }}>
      {glyph}
    </Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: BG,
          borderTopColor: BORDER,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarActiveTintColor: BLUE,
        tabBarInactiveTintColor: TEXT3,
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '700',
          letterSpacing: 1.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'WALLET',
          tabBarIcon: ({ focused }) => <TabIcon glyph="⬜" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="send"
        options={{
          title: 'SEND',
          tabBarIcon: ({ focused }) => <TabIcon glyph="↑" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="mesh"
        options={{
          title: 'NETWORK',
          tabBarIcon: ({ focused }) => <TabIcon glyph="✦" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'SETTINGS',
          tabBarIcon: ({ focused }) => <TabIcon glyph="⚙" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
