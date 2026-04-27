import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import NetInfo from '@react-native-community/netinfo';
import { Colors } from '../../src/constants/colors';
import { PulsingDot } from '../../src/components/PulsingDot';
import { useWalletStore } from '../../src/store/walletStore';
import { signTransaction } from '../../src/crypto/Signer';
import { insertTransaction, insertRelayPacket, updateTransactionStatus } from '../../src/db/TransactionRepo';
import { getNextNonce, incrementNonce } from '../../src/db/LedgerRepo';
import { DEFAULT_CHAIN_ID } from '../../constants/chain';
import { encryptForSender } from '../../src/crypto/Encryptor';
import { loadPrivateKey } from '../../src/crypto/KeyManager';
import { MeshPacket } from '../../src/ble/PacketCodec';
import { useMeshStore } from '../../src/store/meshStore';
import { bytesToHex } from '@noble/hashes/utils';
import { broadcastTransactionDirect, waitForConfirmation } from '../../src/gateway/GatewaySync';

export default function ConfirmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { amount, recipient, recipientPeerId, recipientWallet, sendMode } = useLocalSearchParams<{
    amount: string;
    recipient: string;
    recipientPeerId?: string;
    recipientWallet?: string;
    sendMode?: 'manual' | 'qr' | 'ble';
  }>();
  const { address, publicKey } = useWalletStore();
  const { addToRelayBuffer } = useMeshStore();
  const [sending, setSending] = useState(false);
  const [relayMethod, setRelayMethod] = useState<'BLE Mesh' | 'Direct RPC'>('BLE Mesh');

  const eth = parseFloat(amount || '0');
  const recipientAddr = recipient || '';
  const peerId = recipientPeerId || '';
  const isBleFlow = sendMode === 'ble';

  // Check connectivity once on mount so the UI shows the expected relay method
  useEffect(() => {
    NetInfo.fetch().then((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        setRelayMethod('Direct RPC');
      }
    });
  }, []);

  const shortAddr = (addr: string) => addr ? `${addr.slice(0, 6)}···${addr.slice(-4)}` : '—';

  async function handleConfirm() {
    if (!address || !publicKey) {
      Alert.alert('No Wallet', 'Your wallet is not initialized.');
      return;
    }
    setSending(true);
    try {
      const amountWei = ethers.parseEther(amount).toString();
      const nonce = getNextNonce(address);
      console.log('[Confirm] signing tx — from:', address.slice(0, 8), 'to:', recipientAddr.slice(0, 8), 'amount:', amountWei, 'nonce:', nonce);

      const privKey = await loadPrivateKey();
      if (!privKey) throw new Error('Private key not found');
      const privKeyHex = bytesToHex(privKey);

      const signed = await signTransaction({
        from: address,
        to: recipientAddr,
        amount: amountWei,
        nonce,
        chainId: DEFAULT_CHAIN_ID,
        timestamp: Date.now(),
      });

      const txId = signed.txId.slice(0, 32);
      console.log('[Confirm] tx signed — txId:', txId, 'sig:', signed.signature.slice(0, 12) + '…');

      insertTransaction({
        id: txId,
        from_address: address,
        to_address: recipientAddr,
        amount: amountWei,
        nonce,
        chain_id: DEFAULT_CHAIN_ID,
        timestamp: Date.now(),
        signature: signed.signature,
        status: 'QUEUED_LOCAL',
        tx_hash: null,
      });
      console.log('[Confirm] status → QUEUED_LOCAL — txId:', txId);

      incrementNonce(address);

      // Check connectivity and choose the routing path
      const netState = await NetInfo.fetch();
      const hasInternet = netState.isConnected === true && netState.isInternetReachable !== false;
      console.log('[Confirm] network check — isConnected:', netState.isConnected, 'isInternetReachable:', netState.isInternetReachable, '→ path:', hasInternet ? 'Direct RPC' : 'BLE Mesh');

      if (hasInternet) {
        // ── Direct path: broadcast straight to RPC, skip the mesh ──────────
        console.log('[Confirm] broadcasting directly via RPC — txId:', txId);
        const txHash = await broadcastTransactionDirect(
          { to: recipientAddr, amount: amountWei, nonce },
          privKeyHex,
        );
        updateTransactionStatus(txId, 'BROADCAST', txHash);
        console.log('[Confirm] status → BROADCAST — txId:', txId, 'txHash:', txHash);
        waitForConfirmation(txId, txHash);
      } else {
        // ── Offline path: push into BLE mesh ────────────────────────────────
        const payload = JSON.stringify(signed);
        const encrypted = encryptForSender(payload, privKeyHex);

        const packet: MeshPacket = {
          packetId: txId.slice(0, 16),
          ttl: 12,
          senderPubKey: publicKey,
          recipientPubKey: peerId,
          encryptedPayload: encrypted,
          relayChain: [],
          createdAt: Date.now(),
        };

        insertRelayPacket(packet.packetId, JSON.stringify(packet), packet.ttl);
        addToRelayBuffer(packet);
        updateTransactionStatus(txId, 'IN_MESH');
        console.log('[Confirm] status → IN_MESH — txId:', txId, 'packetId:', packet.packetId);
      }

      router.push({ pathname: '/send/success', params: { amount, recipient: recipientAddr } });
    } catch (e: any) {
      console.error('[Confirm] transaction failed:', e?.message ?? e);
      const raw: string = e?.message ?? 'Something went wrong.';
      // Ethers errors can embed full HTML response bodies — show a clean message instead.
      const msg = raw.includes('<!DOCTYPE') || raw.includes('<html') || raw.length > 200
        ? 'RPC endpoint unreachable. The transaction was saved locally and will be retried when connectivity is restored.'
        : raw;
      Alert.alert('Transaction Failed', msg);
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transfer</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 }]}>
        {/* Status banner */}
        <View style={styles.banner}>
          <View style={styles.bannerAccent} />
          <View style={styles.bannerContent}>
            <PulsingDot color={Colors.primaryContainer} size={10} />
            <Text style={styles.bannerText}>{isBleFlow ? 'PEER SELECTED FOR BLE TRANSFER' : 'RECIPIENT READY'}</Text>
          </View>
        </View>

        {/* Confirmation card */}
        <View style={styles.card}>
          {/* Top glint */}
          <LinearGradient
            colors={['transparent', 'rgba(0,229,204,0.25)', 'transparent']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.glint}
          />

          {/* Recipient */}
          <View style={styles.recipientRow}>
            <View>
              <Text style={styles.detailLabel}>RECIPIENT</Text>
              <Text style={styles.recipientAddr}>{shortAddr(recipientWallet || recipientAddr)}</Text>
            </View>
            <Ionicons name="shield-checkmark-outline" size={18} color="rgba(185,202,197,0.3)" />
          </View>

          <View style={styles.divider} />

          {/* Amount */}
          <View style={styles.amountBlock}>
            <Text style={styles.detailLabel}>AMOUNT TO SEND</Text>
            <Text style={styles.amountText}>{eth.toFixed(4)} ETH</Text>
          </View>

          <View style={styles.divider} />

          {/* Details grid */}
          <View style={styles.detailsGrid}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ENCRYPTION</Text>
              <View style={styles.encryptionValue}>
                <View style={styles.purpleDot} />
                <Text style={styles.detailValue}>AES-256-GCM</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>RELAY METHOD</Text>
              <Text style={styles.detailValue}>{relayMethod}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>FROM</Text>
              <Text style={styles.detailValue}>{address ? shortAddr(address) : '—'}</Text>
            </View>
            {peerId ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>BLE PEER</Text>
                <Text style={styles.detailValue}>{shortAddr(peerId)}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Action buttons */}
      <View style={[styles.actions, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          activeOpacity={sending ? 1 : 0.85}
          disabled={sending}
          onPress={handleConfirm}
          style={styles.confirmBtn}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryContainer]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.confirmGradient}
          >
            {sending ? (
              <ActivityIndicator color={Colors.onPrimary} />
            ) : (
              <Text style={styles.confirmText}>CONFIRM & BROADCAST</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.replace('/(tabs)/wallet')}
          style={styles.cancelBtn}
        >
          <Text style={styles.cancelText}>CANCEL</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  scroll: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,229,204,0.08)', borderWidth: 1, borderColor: 'rgba(0,229,204,0.18)', borderRadius: 12, overflow: 'hidden' },
  bannerAccent: { width: 4, height: '100%', backgroundColor: Colors.primaryContainer, position: 'absolute', left: 0 },
  bannerContent: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12 },
  bannerText: { fontSize: 10, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  card: { backgroundColor: '#141420', borderRadius: 12, borderWidth: 1, borderColor: Colors.white5, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 },
  glint: { height: 2, width: '100%' },
  recipientRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 20 },
  detailLabel: { fontSize: 9, fontWeight: '700', color: 'rgba(185,202,197,0.5)', letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium', marginBottom: 4 },
  recipientAddr: { fontSize: 15, fontWeight: '500', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  divider: { height: 1, backgroundColor: Colors.white5, marginHorizontal: 20 },
  amountBlock: { alignItems: 'center', paddingVertical: 24 },
  amountText: { fontSize: 36, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: -1, fontFamily: 'SpaceGrotesk_700Bold', textShadowColor: 'rgba(0,229,204,0.15)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12 },
  amountUsd: { fontSize: 13, color: 'rgba(185,202,197,0.6)', fontFamily: 'Inter_400Regular', marginTop: 4 },
  detailsGrid: { padding: 20, gap: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailValue: { fontSize: 13, fontWeight: '500', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  encryptionValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  purpleDot: { width: 6, height: 6, borderRadius: 9999, backgroundColor: Colors.secondary },
  peerKeyBadge: { backgroundColor: 'rgba(201,191,255,0.10)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(201,191,255,0.2)' },
  peerKeyText: { fontSize: 11, color: 'rgba(201,191,255,0.8)', fontFamily: 'SpaceGrotesk_500Medium' },
  actions: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  confirmBtn: { borderRadius: 12, overflow: 'hidden', shadowColor: Colors.primaryContainer, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 8 },
  confirmGradient: { height: 56, alignItems: 'center', justifyContent: 'center' },
  confirmText: { fontSize: 14, fontWeight: '700', color: Colors.onPrimary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },
  cancelBtn: { height: 56, borderRadius: 12, borderWidth: 1, borderColor: Colors.white10, backgroundColor: Colors.white5, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 14, fontWeight: '500', color: Colors.onSurfaceVariant, letterSpacing: 1, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_500Medium' },
});
