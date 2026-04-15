import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/design';

type TabIconProps = { focused: boolean };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.bg,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: Colors.blueLight,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: {
          fontFamily: 'Inter_700Bold',
          fontSize: 9,
          letterSpacing: 1.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'WALLET',
          tabBarIcon: ({ focused }: TabIconProps) => (
            <MaterialCommunityIcons
              name="wallet-outline"
              size={22}
              color={focused ? Colors.blueLight : Colors.textTertiary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="send"
        options={{
          title: 'SEND',
          tabBarIcon: ({ focused }: TabIconProps) => (
            <Ionicons
              name="arrow-up-outline"
              size={22}
              color={focused ? Colors.blueLight : Colors.textTertiary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="mesh"
        options={{
          title: 'NETWORK',
          tabBarIcon: ({ focused }: TabIconProps) => (
            <MaterialCommunityIcons
              name="access-point-network"
              size={22}
              color={focused ? Colors.blueLight : Colors.textTertiary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'SETTINGS',
          tabBarIcon: ({ focused }: TabIconProps) => (
            <Ionicons
              name="settings-outline"
              size={22}
              color={focused ? Colors.blueLight : Colors.textTertiary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
