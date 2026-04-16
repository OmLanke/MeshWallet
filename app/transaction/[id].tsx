import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { PulsingDot } from '../../src/components/PulsingDot';

const TX_DATA = {
  status: 'in_mesh',
  amount: '-0.450',
  usd: '1,042.80',
  from: '0x71C2...E8F1',
  to: '0xa8D4...d2f3',
  hash: '0x3f7a...9c21',
  fee: '0.000042 ETH',
  encrypted: true,
};

const JOURNEY = [
  { id: 1, label: 'QUEUED LOCALLY', sub: '14:32:01', status: 'done' },
  { id: 2, label: 'HOP 1 — NODE_77X', sub: '14:32:08', status: 'done' },
  { id: 3, label: 'HOP 2 — NODE_12A', sub: 'Processing...', status: 'active' },
  { id: 4, label: 'GATEWAY BROADCAST', sub: 'Pending', status: 'pending' },
];

function JourneyNode({ item, isLast }: { item: typeof JOURNEY[0]; isLast: boolean }) {
  return (
    <View style={styles.journeyItem}>
      {/* Connector line */}
      {!isLast && <View style={styles.journeyLine} />}

      {/* Node icon */}
      <View style={styles.journeyIconCol}>
        {item.status === 'done' && (
          <View style={styles.nodeDone}>
            <Ionicons name="checkmark" size={12} color={Colors.onPrimary} />
          </View>
        )}
        {item.status === 'active' && (
          <View style={styles.nodeActive}>
            <PulsingDot color={Colors.tertiary} size={8} />
          </View>
        )}
        {item.status === 'pending' && (
          <View style={styles.nodePending} />
        )}
      </View>

      {/* Label */}
      <View style={styles.journeyTextCol}>
        <Text style={[
          styles.journeyLabel,
          item.status === 'active' && { color: Colors.tertiary },
          item.status === 'pending' && { color: Colors.onSurfaceVariant, opacity: 0.5 },
        ]}>
          {item.label}
        </Text>
        <Text style={[
          styles.journeySub,
          item.status === 'active' && { color: Colors.tertiary, opacity: 0.8 },
        ]}>
          {item.sub}
        </Text>
      </View>
    </View>
  );
}

export default function TransactionDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>TRANSACTION</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status badge */}
        <View style={styles.statusRow}>
          <View style={styles.inMeshBadge}>
            <PulsingDot color={Colors.tertiary} size={8} />
            <Text style={styles.inMeshText}>IN MESH</Text>
          </View>
        </View>

        {/* Amount hero */}
        <View style={styles.amountHero}>
          <Text style={styles.amountText}>{TX_DATA.amount} ETH</Text>
          <Text style={styles.amountUsd}>≈ ${TX_DATA.usd} USD</Text>
        </View>

        {/* Packet Journey */}
        <View style={styles.journeyCard}>
          <View style={styles.journeyCardBg} />
          <Text style={styles.sectionLabel}>PACKET JOURNEY</Text>

          <View style={styles.journeyList}>
            {JOURNEY.map((item, i) => (
              <JourneyNode key={item.id} item={item} isLast={i === JOURNEY.length - 1} />
            ))}
          </View>
        </View>

        {/* Details card */}
        <View style={styles.detailCard}>
          <Text style={styles.sectionLabel}>TRANSACTION DETAILS</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>FROM</Text>
            <Text style={styles.detailValue}>{TX_DATA.from}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>TO</Text>
            <Text style={styles.detailValue}>{TX_DATA.to}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>TX HASH</Text>
            <View style={styles.hashRow}>
              <Text style={[styles.detailValue, { color: Colors.primaryContainer }]}>{TX_DATA.hash}</Text>
              <TouchableOpacity>
                <Ionicons name="copy-outline" size={14} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
              <TouchableOpacity>
                <Ionicons name="open-outline" size={14} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>FEE</Text>
            <Text style={styles.detailValue}>{TX_DATA.fee}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ENCRYPTED</Text>
            <View style={styles.encRow}>
              <View style={styles.encDot} />
              <Text style={[styles.detailValue, { color: Colors.primaryContainer }]}>AES-256-GCM</Text>
            </View>
          </View>
        </View>

        {/* Stealth Protection */}
        <View style={styles.stealthCard}>
          <View style={styles.stealthAccent} />
          <View style={styles.stealthContent}>
            <MaterialCommunityIcons name="shield-lock-outline" size={18} color={Colors.secondary} />
            <View style={styles.stealthText}>
              <Text style={styles.stealthTitle}>Stealth Protection Active</Text>
              <Text style={styles.stealthDesc}>
                This transaction is relayed anonymously through the mesh network. No IP or device metadata is exposed.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 14, fontWeight: '700', color: Colors.primaryContainer, letterSpacing: 2, fontFamily: 'SpaceGrotesk_700Bold' },
  scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },

  statusRow: { alignItems: 'center' },
  inMeshBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, backgroundColor: 'rgba(249,188,72,0.12)', borderWidth: 1, borderColor: 'rgba(249,188,72,0.25)' },
  inMeshText: { fontSize: 11, fontWeight: '700', color: Colors.tertiary, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'SpaceGrotesk_700Bold' },

  amountHero: { alignItems: 'center', paddingVertical: 8, gap: 6 },
  amountText: { fontSize: 44, fontWeight: '700', color: Colors.onSurface, letterSpacing: -1.5, fontFamily: 'SpaceGrotesk_700Bold' },
  amountUsd: { fontSize: 14, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },

  journeyCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, padding: 20, gap: 16, overflow: 'hidden' },
  journeyCardBg: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.primaryContainer, opacity: 0.02 },
  sectionLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: 'Inter_500Medium' },
  journeyList: { gap: 0 },

  journeyItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingVertical: 10 },
  journeyLine: { position: 'absolute', left: 19, top: 34, bottom: -10, width: 2, backgroundColor: Colors.white15, zIndex: 0 },
  journeyIconCol: { width: 40, alignItems: 'center', paddingTop: 2, zIndex: 1 },
  nodeDone: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  nodeActive: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(249,188,72,0.15)', borderWidth: 1, borderColor: 'rgba(249,188,72,0.3)', alignItems: 'center', justifyContent: 'center' },
  nodePending: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceContainerHighest, borderWidth: 1, borderColor: Colors.white15 },
  journeyTextCol: { flex: 1, paddingTop: 4, gap: 3 },
  journeyLabel: { fontSize: 12, fontWeight: '700', color: Colors.onSurface, letterSpacing: 0.5, fontFamily: 'SpaceGrotesk_700Bold' },
  journeySub: { fontSize: 10, color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular' },

  detailCard: { backgroundColor: Colors.surfaceContainer, borderRadius: 16, borderWidth: 1, borderColor: Colors.white15, padding: 20, gap: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  detailDivider: { height: 1, backgroundColor: Colors.white5 },
  detailLabel: { fontSize: 9, fontWeight: '700', color: Colors.onSurfaceVariant, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'Inter_500Medium', opacity: 0.6 },
  detailValue: { fontSize: 12, fontWeight: '500', color: Colors.onSurface, fontFamily: 'SpaceGrotesk_500Medium' },
  hashRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  encRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  encDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.secondary },

  stealthCard: { borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201,191,255,0.2)', backgroundColor: 'rgba(71,32,202,0.1)', overflow: 'hidden' },
  stealthAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: Colors.secondary },
  stealthContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16, paddingLeft: 20 },
  stealthText: { flex: 1, gap: 4 },
  stealthTitle: { fontSize: 13, fontWeight: '600', color: Colors.secondary, fontFamily: 'SpaceGrotesk_700Bold' },
  stealthDesc: { fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 17, fontFamily: 'Inter_400Regular' },
});
