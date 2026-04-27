import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface Props {
  rightSlot?: React.ReactNode;
  leftSlot?: React.ReactNode;
  showOfflineBadge?: boolean;
}

export function Header({ rightSlot, leftSlot, showOfflineBadge }: Props) {
  const insets = useSafeAreaInsets();

  const content = (
    <View style={[styles.inner, { paddingTop: insets.top + 8 }]}>
      {leftSlot ?? (
        <View style={styles.logo}>
          <MaterialCommunityIcons name="shield-lock" size={22} color={Colors.primaryContainer} />
          <Text style={styles.logoText}>MeshWallet</Text>
        </View>
      )}
      {showOfflineBadge && (
        <View style={styles.offlineBadge}>
          <View style={styles.offlineDot} />
          <Text style={styles.offlineBadgeText}>OFFLINE MESH: ACTIVE</Text>
        </View>
      )}
      {rightSlot && <View style={styles.right}>{rightSlot}</View>}
    </View>
  );

  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={60} tint="dark" style={styles.container}>
        {content}
      </BlurView>
    );
  }

  return <View style={[styles.container, styles.androidBg]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,229,204,0.10)',
  },
  androidBg: {
    backgroundColor: 'rgba(10,10,15,0.92)',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    minHeight: 56,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primaryContainer,
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: Colors.white15,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 9999,
    backgroundColor: Colors.primaryContainer,
  },
  offlineBadgeText: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: 'Inter_500Medium',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
