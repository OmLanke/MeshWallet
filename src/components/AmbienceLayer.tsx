import { StyleSheet, View } from 'react-native';

interface Props {
  variant?: 'default' | 'send' | 'onboarding';
}

export function AmbienceLayer({ variant = 'default' }: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View
        style={[
          styles.blob,
          styles.topLeft,
          variant === 'send' && styles.sendTopLeft,
          variant === 'onboarding' && styles.onboardingTopLeft,
        ]}
      />
      <View
        style={[
          styles.blob,
          styles.bottomRight,
          variant === 'send' && styles.sendBottomRight,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    borderRadius: 9999,
  },
  topLeft: {
    top: '-10%',
    left: '-10%',
    width: '50%',
    height: '40%',
    backgroundColor: 'rgba(113,255,232,0.04)',
  },
  sendTopLeft: {
    backgroundColor: 'rgba(113,255,232,0.05)',
    top: '-20%',
    left: '-10%',
    width: '60%',
    height: '60%',
  },
  onboardingTopLeft: {
    backgroundColor: 'rgba(123,97,255,0.08)',
    top: '-10%',
    left: '-10%',
  },
  bottomRight: {
    bottom: '-10%',
    right: '-10%',
    width: '50%',
    height: '40%',
    backgroundColor: 'rgba(201,191,255,0.04)',
  },
  sendBottomRight: {
    backgroundColor: 'rgba(201,191,255,0.05)',
    bottom: '-20%',
    right: '-10%',
    width: '60%',
    height: '60%',
  },
});
