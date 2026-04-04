import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useWalletStore } from '../src/store/walletStore';
import { signTransaction, UnsignedTransaction } from '../src/crypto/Signer';
import { addTransaction } from '../src/db/TransactionRepo';
import { getNextNonce } from '../src/db/LedgerRepo';
import { DEFAULT_CHAIN_ID } from '../constants/chain';
import { startPairingMode, stopPairingMode } from '../src/ble/PairingService';
import { encryptToRecipient } from '../src/crypto/Encryptor';
import { MESH_DEFAULT_TTL } from '../constants/ble';
import { db } from '../src/db/schema';
import { encodePacket, MeshPacket } from '../src/ble/PacketCodec';

type PayStep = 'input' | 'scanning' | 'confirm' | 'success';

export default function PayScreen() {
  const router = useRouter();
  const { address, publicKey } = useWalletStore();
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<PayStep>('input');
  const [peerPubKey, setPeerPubKey] = useState('');
  const [loading, setLoading] = useState(false);

  function handleActivateBump() {
    if (!to.trim() || !amount.trim()) {
      Alert.alert('Missing fields', 'Enter a recipient address and amount first.');
      return;
    }
    setStep('scanning');
    startPairingMode((deviceId, pubKey) => {
      stopPairingMode();
      setPeerPubKey(pubKey);
      setStep('confirm');
    }).catch(() => {
      setStep('input');
      Alert.alert('BLE Error', 'Failed to start pairing mode.');
    });
  }

  function handleAbort() {
    stopPairingMode();
    setStep('input');
  }

  async function handleConfirm() {
    if (!address || !publicKey) return;
    setLoading(true);
    try {
      const nonce = getNextNonce(address);
      const tx: UnsignedTransaction = {
        from: address,
        to,
        amount,
        nonce,
        chainId: DEFAULT_CHAIN_ID,
        timestamp: Date.now(),
      };
      const signed = await signTransaction(tx);
      addTransaction(signed);

      // Encrypt payload to recipient
      let encryptedPayload = '';
      if (peerPubKey) {
        try {
          encryptedPayload = encryptToRecipient(JSON.stringify(signed), peerPubKey);
        } catch {
          encryptedPayload = JSON.stringify(signed);
        }
      }

      // Build mesh packet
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
      setTimeout(() => router.replace('/(tabs)/wallet'), 1500);
    } catch (e) {
      Alert.alert('Error', 'Failed to sign or queue transaction.');
    } finally {
      setLoading(false);
    }
  }

  if (step === 'scanning') {
    return (
      <View style={styles.container}>
        <View style={styles.scanHeader}>
          <Text style={styles.scanTitle}>SCANNING FOR PEER</Text>
          <Text style={styles.scanSub}>Proximity bump sensors active. Align devices.</Text>
        </View>
        <View style={styles.scanTerminal}>
          <Text style={styles.termLine}>{`> BUMP_DETECT_DAEMON: ONLINE`}</Text>
          <Text style={styles.termLine}>{`> SEARCHING_PROXIMITY_BLUETOOTH... OK`}</Text>
          <Text style={styles.termLine}>{`> ACCELEROMETER_SYNC_INITIALIZED`}</Text>
          <Text style={styles.termLine}>{`> WAITING FOR KINETIC_TRIGGER_01 _`}</Text>
        </View>
        <View style={styles.txPreview}>
          <Text style={styles.txPreviewLabel}>RECIPIENT_ADDR</Text>
          <Text style={styles.txPreviewVal}>{to.slice(0, 10)}...{to.slice(-4)}</Text>
          <Text style={styles.txPreviewLabel}>AMOUNT_TC</Text>
          <Text style={styles.txPreviewVal}>{amount} ETH</Text>
        </View>
        <TouchableOpacity style={styles.abortBtn} onPress={handleAbort}>
          <Text style={styles.abortText}>Abort Handshake</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (step === 'confirm') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>SEND PAYMENT</Text>
        <View style={styles.confirmCard}>
          <Text style={styles.confirmLabel}>RECIPIENT</Text>
          <Text style={styles.confirmVal}>{to.slice(0, 10)}...{to.slice(-4)}</Text>
          <Text style={styles.confirmLabel}>AMOUNT</Text>
          <Text style={styles.confirmVal}>{amount} ETH</Text>
          <Text style={styles.confirmLabel}>PEER_PUBKEY</Text>
          <Text style={styles.confirmVal}>{peerPubKey.slice(0, 16)}...</Text>
        </View>
        <TouchableOpacity
          style={[styles.sendBtn, loading && styles.sendBtnDisabled]}
          onPress={handleConfirm}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.sendBtnText}>CONFIRM & SEND</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.abortBtn} onPress={handleAbort}>
          <Text style={styles.abortText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (step === 'success') {
    return (
      <View style={styles.container}>
        <Text style={styles.successText}>TRANSACTION QUEUED ✓</Text>
        <Text style={styles.successSub}>Packet stored and entering mesh relay.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backBtn}>← BACK</Text>
        </TouchableOpacity>
        <Text style={styles.title}>SEND PAYMENT</Text>
        <Text style={styles.myAddress}>
          {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '—'}
        </Text>
      </View>

      <Text style={styles.label}>RECIPIENT ADDRESS</Text>
      <TextInput
        style={styles.input}
        value={to}
        onChangeText={setTo}
        placeholder="0x..."
        placeholderTextColor="#007A1F"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.amountRow}>
        <TouchableOpacity
          style={[styles.currencyTab, styles.currencyTabActive]}
        >
          <Text style={styles.currencyText}>ETH</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={[styles.input, styles.amountInput]}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        placeholderTextColor="#007A1F"
        keyboardType="decimal-pad"
      />

      <TouchableOpacity style={styles.bumpBtn} onPress={handleActivateBump}>
        <Text style={styles.bumpBtnText}>⚡ ACTIVATE BUMP</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20, gap: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12 },
  title: { color: '#00FF41', fontFamily: 'monospace', fontSize: 14, fontWeight: '700', letterSpacing: 2 },
  myAddress: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.7 },
  label: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, opacity: 0.7 },
  input: {
    borderWidth: 1, borderColor: '#00FF41', padding: 14,
    color: '#00FF41', fontFamily: 'monospace', fontSize: 14,
    backgroundColor: '#000',
  },
  amountRow: { flexDirection: 'row', gap: 8 },
  currencyTab: { paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: '#007A1F' },
  currencyTabActive: { borderColor: '#00FF41', backgroundColor: '#001A00' },
  currencyText: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12 },
  amountInput: { fontSize: 32, textAlign: 'center', letterSpacing: 4 },
  bumpBtn: { backgroundColor: '#00FF41', padding: 18, alignItems: 'center', marginTop: 8 },
  bumpBtnText: { color: '#000', fontFamily: 'monospace', fontWeight: '900', fontSize: 14, letterSpacing: 2 },
  // Scanning step
  scanHeader: { marginTop: 60, alignItems: 'center', gap: 8 },
  scanTitle: { color: '#00FF41', fontFamily: 'monospace', fontSize: 16, fontWeight: '900', letterSpacing: 3 },
  scanSub: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11, opacity: 0.7, textAlign: 'center' },
  scanTerminal: { borderWidth: 1, borderColor: '#007A1F', padding: 16, gap: 4 },
  termLine: { color: '#00FF41', fontFamily: 'monospace', fontSize: 11 },
  txPreview: { borderWidth: 1, borderColor: '#00FF41', padding: 16, gap: 6 },
  txPreviewLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6 },
  txPreviewVal: { color: '#00FF41', fontFamily: 'monospace', fontSize: 14, fontWeight: '700' },
  abortBtn: { borderWidth: 1, borderColor: '#FF3333', padding: 14, alignItems: 'center', marginTop: 'auto' },
  abortText: { color: '#FF3333', fontFamily: 'monospace', fontSize: 13 },
  // Confirm step
  confirmCard: { borderWidth: 1, borderColor: '#00FF41', padding: 20, gap: 8 },
  confirmLabel: { color: '#00FF41', fontFamily: 'monospace', fontSize: 10, opacity: 0.6 },
  confirmVal: { color: '#00FF41', fontFamily: 'monospace', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  sendBtn: { backgroundColor: '#00FF41', padding: 18, alignItems: 'center' },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText: { color: '#000', fontFamily: 'monospace', fontWeight: '900', fontSize: 14, letterSpacing: 2 },
  // Success step
  successText: { marginTop: 120, color: '#00FF41', fontFamily: 'monospace', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  successSub: { color: '#00FF41', fontFamily: 'monospace', fontSize: 12, textAlign: 'center', opacity: 0.7 },
});
