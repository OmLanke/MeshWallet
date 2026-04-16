import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/colors';

type Status = 'sent' | 'received' | 'pending' | 'in_mesh' | 'confirmed' | 'internal' | 'settled';

const CONFIG: Record<Status, { bg: string; text: string; label: string }> = {
  sent: { bg: 'rgba(255,75,75,0.12)', text: '#FF4B4B', label: 'SENT' },
  settled: { bg: 'rgba(255,75,75,0.12)', text: '#FF4B4B', label: 'SETTLED' },
  received: { bg: 'rgba(0,229,204,0.12)', text: Colors.primaryContainer, label: 'RECEIVED' },
  confirmed: { bg: 'rgba(0,229,204,0.12)', text: Colors.primaryContainer, label: 'CONFIRMED' },
  pending: { bg: 'rgba(249,188,72,0.12)', text: Colors.tertiaryFixedDim, label: 'PENDING' },
  in_mesh: { bg: 'rgba(249,188,72,0.12)', text: Colors.tertiaryFixedDim, label: 'IN MESH' },
  internal: { bg: 'rgba(255,255,255,0.06)', text: Colors.onSurfaceVariant, label: 'INTERNAL' },
};

interface Props {
  status: Status;
}

export function StatusBadge({ status }: Props) {
  const { bg, text, label } = CONFIG[status];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  label: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: 'Inter_500Medium',
  },
});
