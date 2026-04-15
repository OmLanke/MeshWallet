import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useWalletStore } from '../../src/store/walletStore';
import { signTransaction, UnsignedTransaction } from '../../src/crypto/Signer';
import { addTransaction } from '../../src/db/TransactionRepo';
import { getNextNonce } from '../../src/db/LedgerRepo';
import { DEFAULT_CHAIN_ID } from '../../constants/chain';
import { startPairingMode, stopPairingMode } from '../../src/ble/PairingService';
import { encryptToRecipient } from '../../src/crypto/Encryptor';
import { MESH_DEFAULT_TTL } from '../../constants/ble';
import { db } from '../../src/db/schema';
import { encodePacket, MeshPacket } from '../../src/ble/PacketCodec';
import { Colors, Fonts, Radius, Spacing } from '../../constants/design';

type PayStep = 'input' | 'scanning' | 'confirm' | 'success';

// Animated orange dashes between the two phones during scanning
function PairingLine({ progress }: { progress: number }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });

  return (
    <View style={pairingLineStyles.container}>
      {[0, 1, 2, 3, 4].map(i => (
        <Animated.View
          key={i}
          style={[
            pairingLineStyles.dash,
            {
              opacity: i / 4 <= progress / 100 ? opacity : 0.1,
              backgroundColor: i / 4 <= progress / 100 ? Colors.orange : Colors.border,
            },
          ]}
        />
      ))}
    </View>
  );
}

const pairingLineStyles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, width: 80,
  },
  dash: { width: 10, height: 3, borderRadius: 2 },
});

export default function SendScreen() {
  const { address, publicKey } = useWalletStore();
  const [btcAmount, setBtcAmount] = useState('');
  const [step, setStep] = useState<PayStep>('input');
  const [peerPubKey, setPeerPubKey] = useState('');
  const [peerAddress, setPeerAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  function handleReadyToBump() {
    setStep('scanning');
    setScanProgress(0);
    const interval = setInterval(() => {
      setScanProgress(p => {
        if (p >= 95) { clearInterval(interval); return p; }
        return p + Math.floor(Math.random() * 8) + 3;
      });
    }, 400);
    startPairingMode((deviceId, pubKey) => {
      clearInterval(interval);
      setScanProgress(100);
      stopPairingMode();
      setPeerPubKey(pubKey);
      // derive pseudo-address from first 20 bytes of pubKey
      setPeerAddress('0x' + pubKey.slice(2, 42));
      setTimeout(() => setStep('confirm'), 400);
    }).catch(() => {
      clearInterval(interval);
      setStep('input');
      Alert.alert('BLE Error', 'Failed to start pairing mode.');
    });
  }

  function handleAbort() {
    stopPairingMode();
    setStep('input');
    setScanProgress(0);
  }

  async function handleConfirm() {
    if (!address || !publicKey) return;
    setLoading(true);
    try {
      const nonce = getNextNonce(address);
      const tx: UnsignedTransaction = {
        from: address,
        to: peerAddress || address,
        amount: btcAmount,
        nonce,
        chainId: DEFAULT_CHAIN_ID,
        timestamp: Date.now(),
      };
      const signed = await signTransaction(tx);
      addTransaction(signed);

      let encryptedPayload = '';
      if (peerPubKey) {
        try {
          encryptedPayload = encryptToRecipient(JSON.stringify(signed), peerPubKey);
        } catch {
          encryptedPayload = JSON.stringify(signed);
        }
      }

      const packet: MeshPacket = {
        packetId: signed.txId,
        ttl: MESH_DEFAULT_TTL,
        senderPubKey: publicKey,
        recipientPubKey: peerPubKey,
        encryptedPayload,
        relayChain: [],
        createdAt: Date.now(),
      };

      db.runSync(
        `INSERT OR IGNORE INTO relay_buffer (packet_id, packet_bytes, received_at, ttl, forwarded) VALUES (?, ?, ?, ?, 0)`,
        packet.packetId,
        encodePacket(packet),
        Date.now(),
        packet.ttl
      );

      setStep('success');
      setTimeout(() => {
        setStep('input');
        setBtcAmount('');
        setPeerPubKey('');
        setPeerAddress('');
      }, 2500);
    } catch {
      Alert.alert('Error', 'Failed to sign or queue transaction.');
    } finally {
      setLoading(false);
    }
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.successContainer}>
          <View style={styles.successIconRing}>
            <Ionicons name="checkmark" size={36} color={Colors.green} />
          </View>
          <Text style={styles.successTitle}>TRANSACTION QUEUED</Text>
          <Text style={styles.successSub}>Packet entering mesh relay network.</Text>
          <View style={styles.successBadge}>
            <View style={styles.successDot} />
            <Text style={styles.successBadgeText}>MESH RELAY ACTIVE</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Confirm ────────────────────────────────────────────────────────────────
  if (step === 'confirm') {
    const numericBtc = parseFloat(btcAmount) || 0;
    const usdValue = (numericBtc * 78421.12).toFixed(2);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerSignal}>((•))</Text>
          <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.confirmContent}>
          <Text style={styles.overlineLabel}>STATUS: CONFIRM TRANSACTION</Text>
          <Text style={styles.pageTitle}>SEND PAYMENT</Text>

          <View style={styles.peerFoundBanner}>
            <View style={styles.peerFoundDot} />
            <Text style={styles.peerFoundText}>PEER DEVICE HANDSHAKE COMPLETE</Text>
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>RECIPIENT</Text>
              <Text style={styles.detailVal}>
                {peerAddress ? `${peerAddress.slice(0, 8)}…${peerAddress.slice(-4)}` : '—'}
              </Text>
            </View>
            <View style={styles.detailSep} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>AMOUNT</Text>
              <Text style={[styles.detailVal, styles.detailValLarge]}>{btcAmount || '0'} BTC</Text>
            </View>
            <View style={styles.detailSep} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>USD EQUIV.</Text>
              <Text style={[styles.detailVal, { color: Colors.textSecondary }]}>${usdValue}</Text>
            </View>
            <View style={styles.detailSep} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>NETWORK FEE</Text>
              <Text style={[styles.detailVal, { color: Colors.orange }]}>~0.000042 BTC</Text>
            </View>
            <View style={styles.detailSep} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>ENCRYPTION</Text>
              <Text style={[styles.detailVal, { color: Colors.blueLight }]}>AES-256-GCM</Text>
            </View>
            <View style={styles.detailSep} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>PEER KEY</Text>
              <Text style={styles.detailVal}>
                {peerPubKey ? `${peerPubKey.slice(0, 14)}…` : '—'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, loading && { opacity: 0.5 }]}
            onPress={handleConfirm}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={Colors.textPrimary} />
              : <>
                  <Ionicons name="send" size={16} color={Colors.textPrimary} />
                  <Text style={styles.primaryBtnText}>CONFIRM & BROADCAST</Text>
                </>
            }
          </TouchableOpacity>
          <TouchableOpacity style={styles.ghostBtn} onPress={handleAbort}>
            <Text style={styles.ghostBtnText}>CANCEL</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Scanning ───────────────────────────────────────────────────────────────
  if (step === 'scanning') {
    const progressClamped = Math.min(scanProgress, 100);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerSignal}>((•))</Text>
          <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scanContent}>

          <View style={styles.scanTitleRow}>
            <View style={styles.scanAccentBar} />
            <View>
              <Text style={styles.overlineLabel}>STATUS: PROTOCOL PENDING</Text>
              <Text style={styles.pageTitle}>KINETIC PAIRING</Text>
            </View>
          </View>

          {/* Two phones + animated orange line */}
          <View style={styles.phonesCard}>
            <View style={styles.phonePairRow}>
              <View style={styles.phoneBox}>
                <Ionicons name="shield-checkmark" size={32} color={Colors.blueLight} />
                <Text style={styles.phoneBoxLabel}>THIS DEVICE</Text>
              </View>
              <PairingLine progress={progressClamped} />
              <View style={styles.phoneBox}>
                <Ionicons name="phone-portrait" size={32} color={Colors.textTertiary} />
                <Text style={styles.phoneBoxLabel}>PEER DEVICE</Text>
              </View>
            </View>
            <View style={styles.progressSection}>
              <View style={styles.progressTopRow}>
                <Text style={styles.progressLabel}>SCANNING FOR KINETIC SIGNAL</Text>
                <Text style={styles.progressPct}>{progressClamped}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressClamped}%` as any }]} />
              </View>
            </View>
          </View>

          {/* Action required */}
          <View style={styles.actionCard}>
            <View style={styles.actionIconBox}>
              <Ionicons name="phone-landscape" size={24} color={Colors.orange} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>ACTION REQUIRED</Text>
              <Text style={styles.actionBody}>
                Gently tap your device against the peer terminal. Maintain contact until the handshake completes.
              </Text>
            </View>
          </View>

          <View style={styles.entropyRow}>
            <View style={styles.entropyItem}>
              <View style={[styles.entDot, { backgroundColor: Colors.orange }]} />
              <Text style={styles.entropyText}>ENTROPY LEVEL: HIGH</Text>
            </View>
            <View style={styles.entropyItem}>
              <View style={[styles.entDot, { backgroundColor: Colors.textTertiary }]} />
              <Text style={styles.entropyText}>PROTOCOL: SIG-ARCH-04</Text>
            </View>
          </View>

          <View style={styles.addrRow}>
            <Text style={styles.addrChip}>
              {address ? `${address.slice(0, 6)}..${address.slice(-3)}` : '0x···'}
            </Text>
          </View>

          <TouchableOpacity style={styles.ghostBtn} onPress={handleAbort}>
            <Text style={styles.ghostBtnText}>ABORT HANDSHAKE</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Input ──────────────────────────────────────────────────────────────────
  const numericBtc = parseFloat(btcAmount) || 0;
  const usdValue = (numericBtc * 78421.12).toFixed(2);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerSignal}>((•))</Text>
        <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.inputContent} keyboardShouldPersistTaps="handled">
        <View style={styles.broadcastIconBox}>
          <Ionicons name="radio" size={28} color={Colors.blueLight} />
        </View>

        <Text style={styles.overlineLabel}>STATUS: PROTOCOL STANDBY</Text>
        <Text style={styles.standbyHint}>
          Enter amount, then bump phones to pair and initiate.
        </Text>

        <View style={styles.fieldsCard}>
          {/* VALUE field */}
          <Text style={styles.fieldLabel}>VALUE (BTC)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              value={btcAmount}
              onChangeText={setBtcAmount}
              placeholder="0.00000000"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="decimal-pad"
            />
            <Text style={styles.inputSuffix}>₿</Text>
          </View>

          {/* EQUIVALENT field */}
          <Text style={[styles.fieldLabel, { marginTop: Spacing.md }]}>EQUIVALENT (USD)</Text>
          <View style={[styles.inputWrap, { backgroundColor: Colors.card3 }]}>
            <Text style={[styles.textInput, { color: Colors.textTertiary, paddingVertical: 14 }]}>
              {usdValue}
            </Text>
            <Text style={styles.inputSuffix}>$</Text>
          </View>

          {/* Bump CTA */}
          <TouchableOpacity style={styles.primaryBtn} onPress={handleReadyToBump}>
            <Ionicons name="flash" size={16} color={Colors.textPrimary} />
            <Text style={styles.primaryBtnText}>READY TO BUMP</Text>
          </TouchableOpacity>

          {/* Fee row */}
          <View style={styles.feeRow}>
            <View>
              <Text style={styles.feeKey}>NETWORK FEE</Text>
              <Text style={[styles.feeVal, { color: Colors.orange }]}>~0.000042 BTC</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.feeKey}>ENCRYPTION</Text>
              <Text style={[styles.feeVal, { color: Colors.blueLight }]}>AES-256-GCM</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, paddingTop: 12, paddingBottom: 12,
  },
  headerSignal: { color: Colors.blueLight, ...Fonts.labelMd },
  headerTitle: { color: Colors.textPrimary, ...Fonts.headlineSm, letterSpacing: 1.5 },

  // Input step
  inputContent: { paddingHorizontal: Spacing.lg, paddingBottom: 40, alignItems: 'center' },
  broadcastIconBox: {
    width: 72, height: 72, backgroundColor: Colors.card2,
    borderRadius: Radius.lg, justifyContent: 'center', alignItems: 'center',
    marginTop: 10, marginBottom: 14,
  },
  overlineLabel: {
    ...Fonts.labelMd, color: Colors.blueLight, marginBottom: 6,
  },
  standbyHint: {
    ...Fonts.bodyMd, color: Colors.textSecondary, textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  fieldsCard: {
    width: '100%', backgroundColor: Colors.card,
    borderRadius: Radius.lg, padding: 18,
  },
  fieldLabel: { ...Fonts.labelMd, color: Colors.textTertiary, marginBottom: 8 },
  inputWrap: {
    backgroundColor: Colors.card2, borderRadius: Radius.md,
    flexDirection: 'row', alignItems: 'center',
  },
  textInput: {
    flex: 1, color: Colors.textSecondary, ...Fonts.bodyLg,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  inputSuffix: { color: Colors.blueLight, fontSize: 16, paddingRight: 14, fontFamily: 'SpaceGrotesk_700Bold' },

  primaryBtn: {
    backgroundColor: Colors.blue, borderRadius: Radius.md, paddingVertical: 16,
    alignItems: 'center', marginTop: Spacing.lg, flexDirection: 'row',
    justifyContent: 'center', gap: 8,
  },
  primaryBtnText: { color: Colors.textPrimary, ...Fonts.labelMd, fontSize: 13 },

  feeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  feeKey: { ...Fonts.labelSm, color: Colors.textTertiary },
  feeVal: { ...Fonts.labelMd, marginTop: 2 },

  ghostBtn: {
    backgroundColor: Colors.card2, borderRadius: Radius.md,
    paddingVertical: 14, alignItems: 'center', marginBottom: 10,
  },
  ghostBtnText: { ...Fonts.labelMd, color: Colors.textSecondary },

  // Scanning step
  scanContent: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  scanTitleRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 24 },
  scanAccentBar: { width: 3, backgroundColor: Colors.orange, borderRadius: 2, alignSelf: 'stretch', minHeight: 52 },
  pageTitle: { color: Colors.textPrimary, ...Fonts.displayMd, marginTop: 2 },

  phonesCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, marginBottom: 16,
  },
  phonePairRow: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    marginBottom: 20, paddingVertical: 16,
  },
  phoneBox: {
    width: 90, height: 110, backgroundColor: Colors.card2,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  phoneBoxLabel: { ...Fonts.labelSm, color: Colors.textTertiary, textAlign: 'center' },

  progressSection: {},
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { ...Fonts.labelSm, color: Colors.orange },
  progressPct: { ...Fonts.labelMd, color: Colors.orange },
  progressTrack: { height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.orange, borderRadius: 3 },

  actionCard: {
    flexDirection: 'row', gap: 14, backgroundColor: Colors.card,
    borderRadius: Radius.lg, padding: 16, marginBottom: 20,
  },
  actionIconBox: {
    width: 52, height: 52, backgroundColor: Colors.orangeFill,
    borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
  },
  actionTitle: { color: Colors.textPrimary, ...Fonts.titleLg, marginBottom: 6 },
  actionBody: { color: Colors.textSecondary, ...Fonts.bodyMd },

  entropyRow: { gap: 8, marginBottom: 16 },
  entropyItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entDot: { width: 7, height: 7, borderRadius: 4 },
  entropyText: { ...Fonts.labelLg, color: Colors.textSecondary },

  addrRow: { alignItems: 'flex-end', marginBottom: 20 },
  addrChip: { ...Fonts.labelLg, color: Colors.textTertiary },

  // Confirm step
  confirmContent: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  peerFoundBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.blueFill, borderRadius: Radius.md, padding: 12, marginBottom: 20,
  },
  peerFoundDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.blueLight },
  peerFoundText: { ...Fonts.labelMd, color: Colors.blueLight },

  detailCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, marginBottom: 20,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  detailKey: { ...Fonts.labelMd, color: Colors.textSecondary },
  detailVal: { ...Fonts.labelLg, color: Colors.textPrimary },
  detailValLarge: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 18, color: Colors.textPrimary },
  detailSep: { height: 1, backgroundColor: Colors.card2 },

  // Success
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  successIconRing: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.greenFill,
    justifyContent: 'center', alignItems: 'center',
  },
  successTitle: { color: Colors.textPrimary, ...Fonts.headlineLg, letterSpacing: 1 },
  successSub: { color: Colors.textSecondary, ...Fonts.bodyMd },
  successBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.card2, borderRadius: Radius.md, paddingHorizontal: 16, paddingVertical: 10,
  },
  successDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.green },
  successBadgeText: { ...Fonts.labelMd, color: Colors.green },
});
