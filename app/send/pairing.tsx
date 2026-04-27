import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { AmbienceLayer } from '../../src/components/AmbienceLayer';
import { startPeerDiscovery, stopPairingMode } from '../../src/ble/PairingService';

const RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const DISCOVERY_WINDOW_MS = 30_000;

interface DiscoveredPeer {
  id: string;
  walletAddress: string | null;
  discoveredAt: number;
}

export default function PairingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { amount } = useLocalSearchParams<{ amount: string }>();
  const [progress, setProgress] = useState(0);
  const [pairingStatus, setPairingStatus] = useState<'scanning' | 'found' | 'timeout'>('scanning');
  const [peers, setPeers] = useState<DiscoveredPeer[]>([]);
  const cancelledRef = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sortedPeers = useMemo(
    () => [...peers].sort((a, b) => b.discoveredAt - a.discoveredAt),
    [peers],
  );

  const clearTimers = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const startScanProgress = useCallback(() => {
    clearTimers();
    setProgress(0);

    let val = 0;
    progressIntervalRef.current = setInterval(() => {
      val = Math.min(val + 0.45, 97);
      if (!cancelledRef.current) setProgress(Math.round(val));
    }, 80);

    timeoutRef.current = setTimeout(() => {
      if (cancelledRef.current) return;
      clearTimers();
      setProgress(100);
      setPairingStatus((prev) => (prev === 'found' ? prev : 'timeout'));
    }, DISCOVERY_WINDOW_MS);
  }, [clearTimers]);

  const addPeer = useCallback((deviceId: string, walletAddress: string | null) => {
    if (cancelledRef.current) return;

    setPairingStatus('found');
    setProgress((prev) => Math.max(prev, 35));

    setPeers((prev) => {
      const existing = prev.find((peer) => peer.id === deviceId);
      if (existing) {
        return prev.map((peer) =>
          peer.id === deviceId
            ? { ...peer, walletAddress: walletAddress ?? peer.walletAddress, discoveredAt: Date.now() }
            : peer,
        );
      }

      return [{ id: deviceId, walletAddress, discoveredAt: Date.now() }, ...prev];
    });
  }, []);

  const startDiscovery = useCallback(() => {
    setPairingStatus('scanning');
    setPeers([]);
    startScanProgress();

    startPeerDiscovery(addPeer, {
      windowMs: DISCOVERY_WINDOW_MS,
      stopOnFirst: false,
    }).catch((err) => {
      console.warn('[PairingScreen] startPeerDiscovery failed:', err?.message ?? err);
      clearTimers();
      setPairingStatus('timeout');
    });
  }, [addPeer, clearTimers, startScanProgress]);

  useEffect(() => {
    cancelledRef.current = false;
    startDiscovery();

    return () => {
      cancelledRef.current = true;
      clearTimers();
      stopPairingMode();
    };
  }, [clearTimers, startDiscovery]);

  function handlePeerSelect(peer: DiscoveredPeer) {
    if (!peer.walletAddress) return;

    stopPairingMode();
    router.push({
      pathname: '/send/confirm',
      params: {
        amount,
        recipient: peer.walletAddress,
        recipientWallet: peer.walletAddress,
        recipientPeerId: peer.id,
        sendMode: 'ble',
      },
    });
  }

  function handleManualScan() {
    stopPairingMode();
    startDiscovery();
  }

  function short(value: string, start = 8, end = 6): string {
    if (!value) return '—';
    return `${value.slice(0, start)}…${value.slice(-end)}`;
  }

  const strokeDash = CIRCUMFERENCE * (1 - progress / 100);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AmbienceLayer variant="send" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transfer</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.body}>
        {/* Progress arc */}
        <View style={styles.arcWrapper}>
          <Svg width={220} height={220} viewBox="0 0 220 220">
            {/* Background track */}
            <Circle
              cx={110} cy={110} r={RADIUS}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={8}
              fill="none"
            />
            {/* Progress fill */}
            <Circle
              cx={110} cy={110} r={RADIUS}
              stroke={Colors.primaryContainer}
              strokeWidth={8}
              fill="none"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={strokeDash}
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
            />
          </Svg>

          {/* Center text */}
          <View style={styles.arcCenter}>
            <Text style={styles.progressPct}>{progress}%</Text>
            <Text style={styles.syncLabel}>
              {pairingStatus === 'found' ? 'PEERS DISCOVERED' : pairingStatus === 'timeout' ? 'SCAN WINDOW CLOSED' : 'SCANNING...'}
            </Text>
          </View>
        </View>

        {/* Phones */}
        <View style={styles.phonesRow}>
          <View style={styles.phoneBlock}>
            <View style={[styles.phone, { borderColor: Colors.primaryContainer }]}>
              <View style={styles.phoneScreen}>
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(0,229,204,0.3)', width: 40 }]} />
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(255,255,255,0.05)', width: 28 }]} />
              </View>
            </View>
            <Text style={styles.phoneLabel}>THIS DEVICE</Text>
          </View>

          <View style={styles.connectDashes}>
            {[0,1,2,3,4].map((i) => (
              <View key={i} style={styles.dash} />
            ))}
          </View>

          <View style={styles.phoneBlock}>
            <View style={[styles.phone, { borderColor: Colors.white15 }]}>
              <View style={styles.phoneScreen}>
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(201,191,255,0.2)', width: 40 }]} />
                <View style={[styles.phoneLine, { backgroundColor: 'rgba(255,255,255,0.05)', width: 28 }]} />
              </View>
            </View>
            <Text style={[styles.phoneLabel, { color: Colors.onSurfaceVariant }]}>PEER DEVICE</Text>
          </View>
        </View>

        <Text style={styles.scanningText}>
          Select which nearby peer should receive this payment
        </Text>

        <View style={styles.peerListCard}>
          <Text style={styles.peerListTitle}>AVAILABLE PEERS</Text>

          <ScrollView
            style={styles.peerScroll}
            contentContainerStyle={styles.peerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {sortedPeers.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="radio-outline" size={18} color={Colors.onSurfaceVariant} />
                <Text style={styles.emptyText}>No peers discovered yet</Text>
              </View>
            ) : (
              sortedPeers.map((peer) => {
                const canSend = Boolean(peer.walletAddress);
                return (
                  <View key={peer.id} style={styles.peerRow}>
                    <View style={styles.peerMeta}>
                      <Text style={styles.peerAddressText}>
                        {peer.walletAddress ? short(peer.walletAddress, 10, 6) : 'Wallet unavailable'}
                      </Text>
                      <Text style={styles.peerDeviceText}>PEER ID {short(peer.id, 12, 6)}</Text>
                    </View>

                    <TouchableOpacity
                      disabled={!canSend}
                      onPress={() => handlePeerSelect(peer)}
                      style={[styles.selectBtn, !canSend && styles.selectBtnDisabled]}
                    >
                      <Text style={[styles.selectText, !canSend && styles.selectTextDisabled]}>
                        {canSend ? 'SELECT' : 'UNAVAILABLE'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        {pairingStatus === 'timeout' ? (
          <View style={{ gap: 12 }}>
            <Text style={{ textAlign: 'center', color: Colors.error, fontSize: 13, fontFamily: 'Inter_400Regular' }}>
              Discovery window expired. Retry to refresh peers.
            </Text>
            <TouchableOpacity onPress={handleManualScan} style={styles.manualBtn}>
              <Ionicons name="bluetooth" size={16} color={Colors.primary} />
              <Text style={styles.manualText}>SCAN AGAIN</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.replace('/(tabs)/wallet')} style={styles.abortBtn}>
              <Text style={styles.abortText}>GO BACK</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <TouchableOpacity onPress={handleManualScan} style={styles.manualBtn}>
              <Ionicons name="refresh" size={16} color={Colors.primary} />
              <Text style={styles.manualText}>REFRESH PEER LIST</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.replace('/(tabs)/wallet')} style={styles.abortBtn}>
              <Text style={styles.abortText}>ABORT TRANSACTION</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingHorizontal: 24 },
  arcWrapper: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  arcCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 4 },
  progressPct: { fontSize: 48, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  syncLabel: { fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  phonesRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  phoneBlock: { alignItems: 'center', gap: 8 },
  phone: { width: 64, height: 110, borderRadius: 14, borderWidth: 2, backgroundColor: Colors.surfaceContainerHighest, padding: 6, overflow: 'hidden' },
  phoneScreen: { flex: 1, backgroundColor: Colors.surfaceContainerLowest, borderRadius: 10, padding: 8, gap: 6, alignItems: 'flex-start', paddingTop: 16 },
  phoneLine: { height: 5, borderRadius: 3 },
  phoneLabel: { fontSize: 9, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  connectDashes: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dash: { width: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(0,229,204,0.3)' },
  scanningText: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', letterSpacing: 0.5, textAlign: 'center' },
  peerListCard: { width: '100%', backgroundColor: Colors.surfaceContainerLow, borderRadius: 14, borderWidth: 1, borderColor: Colors.white10, padding: 12, gap: 8 },
  peerListTitle: { fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  peerScroll: { maxHeight: 200 },
  peerScrollContent: { gap: 10 },
  emptyState: { borderRadius: 10, borderWidth: 1, borderColor: Colors.white5, paddingVertical: 20, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { fontSize: 12, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },
  peerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.white5, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: Colors.surfaceContainerLowest },
  peerMeta: { flex: 1, gap: 3 },
  peerAddressText: { fontSize: 13, color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  peerDeviceText: { fontSize: 10, color: Colors.onSurfaceVariant, letterSpacing: 1, fontFamily: 'Inter_400Regular' },
  selectBtn: { height: 34, borderRadius: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,229,204,0.12)', borderWidth: 1, borderColor: Colors.primary },
  selectBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: Colors.white10 },
  selectText: { fontSize: 11, color: Colors.primary, letterSpacing: 1.2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  selectTextDisabled: { color: Colors.onSurfaceVariant },
  footer: { paddingHorizontal: 24, paddingTop: 8 },
  manualBtn: { height: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(0,229,204,0.08)', borderWidth: 1, borderColor: Colors.primary },
  manualText: { fontSize: 12, fontWeight: '700', color: Colors.primary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  abortBtn: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: Colors.white15, alignItems: 'center', justifyContent: 'center' },
  abortText: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
});
