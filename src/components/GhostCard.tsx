import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '../constants/colors';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'low' | 'lowest' | 'high';
}

const bgMap = {
  default: Colors.surfaceContainer,
  low: Colors.surfaceContainerLow,
  lowest: Colors.surfaceContainerLowest,
  high: Colors.surfaceContainerHigh,
};

export function GhostCard({ children, style, variant = 'default' }: Props) {
  return (
    <View style={[styles.card, { backgroundColor: bgMap[variant] }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.white15,
    overflow: 'hidden',
  },
});
