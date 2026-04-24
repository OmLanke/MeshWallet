import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { AmbienceLayer } from '../../src/components/AmbienceLayer';
import { useWallet } from '../../src/hooks/useWallet';

const ETH_TO_USD = 2307.5;

const KEYS = ['1','2','3','4','5','6','7','8','9','.','0','⌫'];

export default function SendAmountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isBump = mode === 'bump';
  const [amount, setAmount] = useState('0');
  const { displayBalance, isInitialized } = useWallet();

  const amountNum = parseFloat(amount || '0');
  const balanceNum = parseFloat(displayBalance || '0');
  const insufficient = isInitialized && amountNum > 0 && amountNum > balanceNum;

  const cursorAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, { toValue: 0, duration: 500, easing: Easing.step0, useNativeDriver: true }),
        Animated.timing(cursorAnim, { toValue: 1, duration: 500, easing: Easing.step0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  function handleKey(k: string) {
    setAmount((prev) => {
      if (k === '⌫') return prev.length > 1 ? prev.slice(0, -1) : '0';
      if (k === '.' && prev.includes('.')) return prev;
      if (prev === '0' && k !== '.') return k;
      if (prev.split('.')[1]?.length >= 6) return prev;
      return prev + k;
    });
  }

  const usd = (parseFloat(amount || '0') * ETH_TO_USD).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AmbienceLayer variant="send" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transfer</Text>
        <TouchableOpacity style={styles.settingsBtn}>
          <MaterialCommunityIcons name="ethernet" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
      </View>

      {/* Protocol label */}
      <View style={styles.labelBlock}>
        <Text style={styles.protocolLabel}>TRANSACTION PROTOCOL</Text>
        <Text style={styles.screenTitle}>{isBump ? 'BUMP PAYMENT' : 'SEND PAYMENT'}</Text>
      </View>

      {/* Amount display */}
      <View style={styles.amountBlock}>
        <View style={styles.amountRow}>
          <Text style={styles.ethSymbol}>Ξ</Text>
          <Text style={[styles.amountText, insufficient && { color: Colors.error }]}>{amount}</Text>
          <Animated.View style={[styles.cursor, { opacity: cursorAnim }]} />
        </View>
        <Text style={styles.usdText}>≈ $ {usd} USD</Text>
        {isInitialized && (
          <Text style={[styles.balanceHint, insufficient && { color: Colors.error }]}>
            {insufficient ? 'Insufficient balance — ' : 'Available: '}
            {displayBalance} ETH
          </Text>
        )}
      </View>

      {/* Info rows */}
      <View style={styles.infoRows}>
        <View style={styles.infoRow}>
          <View style={styles.infoIconBg}>
            <MaterialCommunityIcons name="network-outline" size={18} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.infoRowLabel}>FEE ESTIMATE</Text>
            <Text style={styles.infoRowValue}>Network Fee ~0.000042 ETH</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <View style={[styles.infoIconBg, { backgroundColor: 'rgba(201,191,255,0.10)' }]}>
            <MaterialCommunityIcons name="lock" size={18} color={Colors.secondary} />
          </View>
          <View>
            <Text style={styles.infoRowLabel}>SECURITY LAYER</Text>
            <Text style={styles.infoRowValue}>Encryption: AES-256-GCM</Text>
          </View>
        </View>
      </View>

      {/* Numpad */}
      <View style={styles.numpad}>
        {KEYS.map((k) => (
          <TouchableOpacity
            key={k}
            onPress={() => handleKey(k)}
            activeOpacity={0.7}
            style={styles.numKey}
          >
            {k === '⌫' ? (
              <Ionicons name="backspace-outline" size={22} color={Colors.onSurfaceVariant} />
            ) : (
              <Text style={styles.numKeyText}>{k}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* CTA */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          activeOpacity={insufficient ? 1 : 0.85}
          disabled={insufficient || amountNum === 0}
          onPress={() => {
            if (isBump) {
              router.push({ pathname: '/bump', params: { amount } });
            } else {
              router.push({ pathname: '/send/pairing', params: { amount } });
            }
          }}
          style={[styles.ctaBtn, (insufficient || amountNum === 0) && { opacity: 0.45 }]}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryContainer]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>{isBump ? 'BUMP TO PAIR' : 'FIND PEER'}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(0,229,204,0.08)' },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  settingsBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  labelBlock: { alignItems: 'center', paddingTop: 20, paddingBottom: 8 },
  protocolLabel: { fontSize: 9, color: 'rgba(185,202,197,0.6)', letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_400Regular' },
  screenTitle: { fontSize: 22, fontWeight: '700', color: Colors.onSurface, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  amountBlock: { alignItems: 'center', paddingVertical: 16, gap: 8 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  ethSymbol: { fontSize: 32, color: 'rgba(113,255,232,0.4)', fontFamily: 'SpaceGrotesk_300Light' },
  amountText: { fontSize: 64, fontWeight: '700', color: Colors.onSurface, letterSpacing: -2, fontFamily: 'SpaceGrotesk_700Bold' },
  cursor: { width: 3, height: 52, backgroundColor: Colors.primary, borderRadius: 2, marginLeft: 2 },
  usdText: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'Inter_500Medium' },
  balanceHint: { fontSize: 11, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', marginTop: 4 },
  infoRows: { paddingHorizontal: 20, gap: 10, marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: Colors.surfaceContainerLow, borderWidth: 1, borderColor: 'rgba(255,255,255,0.03)' },
  infoIconBg: { width: 40, height: 40, borderRadius: 9999, backgroundColor: 'rgba(113,255,232,0.10)', alignItems: 'center', justifyContent: 'center' },
  infoRowLabel: { fontSize: 9, color: 'rgba(185,202,197,0.5)', letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_400Regular' },
  infoRowValue: { fontSize: 13, fontWeight: '500', color: Colors.onSurface, fontFamily: 'Inter_500Medium' },
  numpad: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20 },
  numKey: { width: '33.33%', height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  numKeyText: { fontSize: 24, fontWeight: '700', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_700Bold' },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
  ctaBtn: { borderRadius: 16, overflow: 'hidden', shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
  ctaGradient: { height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  ctaText: { fontSize: 15, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
});
