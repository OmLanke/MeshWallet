import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../constants/colors';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export type ActiveTab = 'wallet' | 'network' | 'history' | 'profile' | 'send' | 'receive';

interface NavItem {
  key: ActiveTab;
  route: string;
  icon: (active: boolean) => React.ReactNode;
}

function WalletIcon({ active }: { active: boolean }) {
  return (
    <Ionicons
      name={active ? 'wallet' : 'wallet-outline'}
      size={22}
      color={active ? Colors.onPrimary : Colors.onSurfaceVariant}
    />
  );
}
function NetworkIcon({ active }: { active: boolean }) {
  return (
    <MaterialCommunityIcons
      name="hub"
      size={22}
      color={active ? Colors.onPrimary : Colors.onSurfaceVariant}
    />
  );
}
function HistoryIcon({ active }: { active: boolean }) {
  return (
    <Ionicons
      name={active ? 'time' : 'time-outline'}
      size={22}
      color={active ? Colors.onPrimary : Colors.onSurfaceVariant}
    />
  );
}
function ProfileIcon({ active }: { active: boolean }) {
  return (
    <Ionicons
      name={active ? 'person' : 'person-outline'}
      size={22}
      color={active ? Colors.onPrimary : Colors.onSurfaceVariant}
    />
  );
}

const NAV_ITEMS: NavItem[] = [
  { key: 'wallet', route: '/(tabs)/wallet', icon: (a) => <WalletIcon active={a} /> },
  { key: 'network', route: '/(tabs)/network', icon: (a) => <NetworkIcon active={a} /> },
  { key: 'history', route: '/(tabs)/history', icon: (a) => <HistoryIcon active={a} /> },
  { key: 'profile', route: '/(tabs)/profile', icon: (a) => <ProfileIcon active={a} /> },
];

interface Props {
  activeTab: ActiveTab;
}

export function BottomNav({ activeTab }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { bottom: Math.max(insets.bottom, 16) + 8 }]}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={40} tint="dark" style={styles.pill}>
          <NavContent activeTab={activeTab} router={router} />
        </BlurView>
      ) : (
        <View style={[styles.pill, styles.androidPill]}>
          <NavContent activeTab={activeTab} router={router} />
        </View>
      )}
    </View>
  );
}

function NavContent({ activeTab, router }: { activeTab: ActiveTab; router: ReturnType<typeof useRouter> }) {
  return (
    <View style={styles.row}>
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === activeTab;
        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => router.push(item.route as any)}
            style={styles.tabBtn}
            activeOpacity={0.7}
          >
            {isActive ? (
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.activeIconBg}
              >
                {item.icon(true)}
              </LinearGradient>
            ) : (
              <View style={styles.inactiveIconBg}>{item.icon(false)}</View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: Colors.white15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  androidPill: {
    backgroundColor: 'rgba(31,31,37,0.92)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconBg: {
    width: 46,
    height: 46,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  inactiveIconBg: {
    width: 46,
    height: 46,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
