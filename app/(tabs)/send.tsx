import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

const BG = '#0A0E1A';
const CARD = '#141A2E';
const CARD2 = '#1A2235';
const BORDER = '#1E2D45';
const BLUE = '#3B82F6';
const ORANGE = '#F59E0B';
const TEXT = '#FFFFFF';
const TEXT2 = '#94A3B8';
const TEXT3 = '#475569';
const GREEN = '#10B981';

type PayStep = 'input' | 'scanning' | 'confirm' | 'success';

export default function SendScreen() {
  const { address, publicKey } = useWalletStore();
  const [btcAmount, setBtcAmount] = useState('');
  const [to, setTo] = useState('');
  const [step, setStep] = useState<PayStep>('input');
  const [peerPubKey, setPeerPubKey] = useState('');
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
        to,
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
        `INSERT OR IGNORE INTO relay_buffer (packet_id, packet_bytes, created_at) VALUES (?, ?, ?)`,
        packet.packetId,
        encodePacket(packet),
        Date.now()
      );

      setStep('success');
      setTimeout(() => {
        setStep('input');
        setBtcAmount('');
        setTo('');
      }, 2000);
    } catch {
      Alert.alert('Error', 'Failed to sign or queue transaction.');
    } finally {
      setLoading(false);
    }
  }

  if (step === 'success') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>TRANSACTION QUEUED</Text>
          <Text style={styles.successSub}>Packet stored and entering mesh relay.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'confirm') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>((•))</Text>
            <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
          </View>
          <Text style={styles.headerMenu}>⊞</Text>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.confirmContent}>
          <Text style={styles.statusLabel}>STATUS: CONFIRM TRANSACTION</Text>
          <Text style={styles.pageTitle}>SEND PAYMENT</Text>
          <View style={styles.confirmCard}>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmKey}>RECIPIENT</Text>
              <Text style={styles.confirmVal}>
                {to ? `${to.slice(0, 8)}...${to.slice(-4)}` : '—'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.confirmRow}>
              <Text style={styles.confirmKey}>AMOUNT</Text>
              <Text style={[styles.confirmVal, { color: TEXT, fontSize: 18 }]}>{btcAmount || '0'} BTC</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.confirmRow}>
              <Text style={styles.confirmKey}>PEER KEY</Text>
              <Text style={styles.confirmVal}>
                {peerPubKey ? `${peerPubKey.slice(0, 12)}...` : '—'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.confirmRow}>
              <Text style={styles.confirmKey}>NETWORK FEE</Text>
              <Text style={[styles.confirmVal, { color: ORANGE }]}>~0.000042 BTC</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.bumpBtn, loading && { opacity: 0.5 }]}
            onPress={handleConfirm}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={TEXT} />
              : <Text style={styles.bumpBtnText}>CONFIRM & BROADCAST</Text>
            }
          </TouchableOpacity>
          <TouchableOpacity style={styles.abortBtn} onPress={handleAbort}>
            <Text style={styles.abortText}>CANCEL</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'scanning') {
    const progressClamped = Math.min(scanProgress, 100);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>((•))</Text>
            <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
          </View>
          <Text style={styles.headerMenu}>⊞</Text>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scanContent}>
          <View style={styles.scanStatusRow}>
            <View style={styles.scanStatusBar} />
            <View>
              <Text style={styles.statusLabel}>STATUS: PROTOCOL PENDING</Text>
              <Text style={styles.pageTitle}>KINETIC PAIRING</Text>
            </View>
          </View>

          {/* Two phones visual */}
          <View style={styles.phonesContainer}>
            <View style={styles.phonePair}>
              <View style={styles.phone}>
                <Text style={styles.phoneIcon}>🛡</Text>
              </View>
              <View style={styles.phoneDivider}>
                <View style={styles.phoneDividerDot} />
              </View>
              <View style={styles.phone}>
                <Text style={styles.phoneIcon}>⚡</Text>
              </View>
            </View>
            <View style={styles.progressBox}>
              <View style={styles.progressTopRow}>
                <Text style={styles.progressLabel}>SCANNING FOR KINETIC SIGNAL...</Text>
                <Text style={styles.progressPct}>{progressClamped}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressClamped}%` }]} />
              </View>
            </View>
          </View>

          {/* Action Required */}
          <View style={styles.actionCard}>
            <View style={styles.actionIconBox}>
              <Text style={styles.actionIconText}>📳</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>ACTION REQUIRED</Text>
              <Text style={styles.actionBody}>
                Gently tap your device against the pairing terminal. Maintain physical contact until the handshake completes.
              </Text>
            </View>
          </View>

          <View style={styles.entropyRow}>
            <View style={styles.entropyItem}>
              <View style={styles.entropyDotOrange} />
              <Text style={styles.entropyText}>ENTROPY LEVEL: HIGH</Text>
            </View>
            <View style={styles.entropyItem}>
              <View style={styles.entropyDotGrey} />
              <Text style={styles.entropyText}>PROTOCOL: SIG-ARCH-04</Text>
            </View>
          </View>

          <View style={styles.addrChipRow}>
            <Text style={styles.addrChip}>
              {address ? `${address.slice(0, 6)}..${address.slice(-3)}` : '0x···'}
            </Text>
          </View>

          <TouchableOpacity style={styles.abortBtn} onPress={handleAbort}>
            <Text style={styles.abortText}>ABORT HANDSHAKE</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Input state
  const numericBtc = parseFloat(btcAmount) || 0;
  const usdValue = (numericBtc * 78421.12).toFixed(2);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>((•))</Text>
          <Text style={styles.headerTitle}>VAULT_ARCHITECT</Text>
        </View>
        <Text style={styles.headerMenu}>⊞</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.inputContent} keyboardShouldPersistTaps="handled">
        {/* Broadcast icon */}
        <View style={styles.broadcastBox}>
          <Text style={styles.broadcastIcon}>((•))</Text>
        </View>

        <Text style={styles.statusLabel}>STATUS: PROTOCOL STANDBY</Text>
        <Text style={styles.standbyHint}>Position devices and bump to initiate handshake.</Text>

        <View style={styles.fieldsCard}>
          <Text style={styles.fieldLabel}>RECIPIENT ADDRESS (OPTIONAL)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              value={to}
              onChangeText={setTo}
              placeholder="0x..."
              placeholderTextColor={TEXT3}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 16 }]}>VALUE (BTC)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={[styles.textInput, styles.amountInput]}
              value={btcAmount}
              onChangeText={setBtcAmount}
              placeholder="0.00000000"
              placeholderTextColor={TEXT3}
              keyboardType="decimal-pad"
            />
            <Text style={styles.inputSuffix}>₿</Text>
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 16 }]}>EQUIVALENT (USD)</Text>
          <View style={[styles.inputWrap, { backgroundColor: CARD2 }]}>
            <Text style={[styles.textInput, { paddingVertical: 14, color: TEXT3 }]}>
              {usdValue}
            </Text>
            <Text style={styles.inputSuffix}>$</Text>
          </View>

          <TouchableOpacity style={styles.bumpBtn} onPress={handleReadyToBump}>
            <Text style={styles.bumpIconText}>⚡</Text>
            <Text style={styles.bumpBtnText}>READY TO BUMP</Text>
          </TouchableOpacity>

          <View style={styles.feeRow}>
            <Text style={styles.feeText}>
              NETWORK FEE{'\n'}
              <Text style={{ color: ORANGE }}>~0.000042 BTC</Text>
            </Text>
            <Text style={[styles.feeText, { textAlign: 'right' }]}>
              ENCRYPTION{'\n'}
              <Text style={{ color: BLUE }}>AES-256-GCM</Text>
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { color: BLUE, fontSize: 14, fontWeight: '700' },
  headerTitle: { color: TEXT, fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },
  headerMenu: { color: TEXT2, fontSize: 18 },
  // Input state
  inputContent: { paddingHorizontal: 20, paddingBottom: 30, alignItems: 'center' },
  broadcastBox: {
    width: 72, height: 72, backgroundColor: CARD2,
    borderRadius: 16, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: BORDER, marginTop: 10, marginBottom: 14,
  },
  broadcastIcon: { color: BLUE, fontSize: 20, fontWeight: '700' },
  statusLabel: { color: BLUE, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  standbyHint: { color: TEXT2, fontSize: 13, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  fieldsCard: {
    width: '100%', backgroundColor: CARD,
    borderWidth: 1, borderColor: BORDER, borderRadius: 12, padding: 18,
  },
  fieldLabel: { color: TEXT3, fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  inputWrap: {
    backgroundColor: CARD2, borderRadius: 8,
    borderWidth: 1, borderColor: BORDER,
    flexDirection: 'row', alignItems: 'center',
  },
  textInput: {
    flex: 1, color: TEXT2, fontSize: 15, paddingHorizontal: 14, paddingVertical: 14,
  },
  amountInput: { fontSize: 17, letterSpacing: 1 },
  inputSuffix: { color: BLUE, fontSize: 16, paddingRight: 14, fontWeight: '700' },
  bumpBtn: {
    backgroundColor: BLUE, borderRadius: 8, paddingVertical: 16,
    alignItems: 'center', marginTop: 20, flexDirection: 'row',
    justifyContent: 'center', gap: 8,
  },
  bumpIconText: { color: TEXT, fontSize: 16 },
  bumpBtnText: { color: TEXT, fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  feeRow: {
    flexDirection: 'row', justifyContent: 'space-between', marginTop: 14,
  },
  feeText: { color: TEXT3, fontSize: 10, fontWeight: '600', letterSpacing: 0.5, lineHeight: 16 },
  // Scanning state
  scanContent: { paddingHorizontal: 20, paddingBottom: 30 },
  scanStatusRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 24 },
  scanStatusBar: { width: 3, backgroundColor: ORANGE, borderRadius: 2, alignSelf: 'stretch' },
  pageTitle: { color: TEXT, fontSize: 26, fontWeight: '900', letterSpacing: 0.5 },
  phonesContainer: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER, padding: 16, marginBottom: 20, overflow: 'hidden',
  },
  phonePair: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 0, marginBottom: 20, paddingVertical: 20,
  },
  phone: {
    width: 100, height: 140, backgroundColor: CARD2,
    borderRadius: 12, borderWidth: 1, borderColor: BORDER,
    justifyContent: 'center', alignItems: 'center',
  },
  phoneIcon: { fontSize: 36 },
  phoneDivider: { width: 30, alignItems: 'center' },
  phoneDividerDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: ORANGE },
  progressBox: { paddingTop: 8 },
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { color: ORANGE, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  progressPct: { color: ORANGE, fontSize: 12, fontWeight: '800' },
  progressTrack: {
    height: 6, backgroundColor: BORDER, borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: ORANGE, borderRadius: 3 },
  actionCard: {
    flexDirection: 'row', gap: 14,
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER, padding: 16, marginBottom: 20,
  },
  actionIconBox: {
    width: 52, height: 52, backgroundColor: '#1C1407',
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  actionIconText: { fontSize: 26 },
  actionTitle: { color: TEXT, fontSize: 13, fontWeight: '800', letterSpacing: 0.5, marginBottom: 6 },
  actionBody: { color: TEXT2, fontSize: 13, lineHeight: 20 },
  entropyRow: { gap: 8, marginBottom: 16 },
  entropyItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entropyDotOrange: { width: 7, height: 7, borderRadius: 4, backgroundColor: ORANGE },
  entropyDotGrey: { width: 7, height: 7, borderRadius: 4, backgroundColor: TEXT3 },
  entropyText: { color: TEXT2, fontSize: 11, fontWeight: '600' },
  addrChipRow: { alignItems: 'flex-end', marginBottom: 20 },
  addrChip: { color: TEXT3, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  abortBtn: {
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 8,
    paddingVertical: 14, alignItems: 'center', marginBottom: 10,
  },
  abortText: { color: TEXT2, fontSize: 12, fontWeight: '700', letterSpacing: 1.5 },
  // Confirm state
  confirmContent: { paddingHorizontal: 20, paddingBottom: 30 },
  confirmCard: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER, padding: 18, marginBottom: 20,
  },
  confirmRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  confirmKey: { color: TEXT2, fontSize: 12 },
  confirmVal: { color: TEXT, fontSize: 13, fontWeight: '700' },
  divider: { height: 1, backgroundColor: BORDER },
  // Success state
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  successIcon: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#0D2B20',
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: GREEN,
  },
  successIconText: { color: GREEN, fontSize: 36, fontWeight: '900' },
  successTitle: { color: TEXT, fontSize: 20, fontWeight: '900', letterSpacing: 1.5 },
  successSub: { color: TEXT2, fontSize: 13 },
});
