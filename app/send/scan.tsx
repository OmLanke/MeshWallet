import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { NativeModules, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// expo-camera's native module may be absent in older EAS dev builds.
// Guard the import so the app doesn't crash on Android when it's missing.
const cameraAvailable = !!NativeModules.ExpoCamera;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let CameraView: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let useCameraPermissionsImpl: (() => any) | null = null;
if (cameraAvailable) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const cam = require('expo-camera');
    CameraView = cam.CameraView;
    useCameraPermissionsImpl = cam.useCameraPermissions;
  } catch (_) {}
}

function useCameraPermissions(): [{ granted: boolean } | null, () => Promise<void>] {
  if (useCameraPermissionsImpl) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useCameraPermissionsImpl();
  }
  return [null, async () => {}];
}
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { AmbienceLayer } from '../../src/components/AmbienceLayer';

const ETH_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

export default function QRScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { amount } = useLocalSearchParams<{ amount: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannedRef = useRef(false);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  function handleBarcode({ data }: { data: string }) {
    if (scannedRef.current) return;
    const addr = data.trim();

    // Accept plain ETH addresses or ethereum:0x... URIs
    const resolved = addr.startsWith('ethereum:') ? addr.slice(9).split('?')[0] : addr;

    if (!ETH_ADDRESS_RE.test(resolved)) {
      setError('Not a valid wallet address — try again');
      setTimeout(() => setError(null), 2500);
      return;
    }

    scannedRef.current = true;
    setScanned(true);

    // Small delay so the green flash is visible before navigation
    setTimeout(() => {
      router.replace({ pathname: '/send/confirm', params: { amount, recipient: resolved } });
    }, 300);
  }

  if (!cameraAvailable) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <AmbienceLayer variant="send" />
        <Ionicons name="camera-outline" size={48} color={Colors.onSurfaceVariant} style={{ marginBottom: 20 }} />
        <Text style={styles.deniedTitle}>Camera Not Available</Text>
        <Text style={styles.deniedBody}>
          This build does not include the camera module.{'\n'}
          Use Manual or BLE mode to send a payment.
        </Text>
        <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
          <Text style={styles.backLinkText}>← Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <Text style={styles.infoText}>Requesting camera permission…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <AmbienceLayer variant="send" />
        <Ionicons name="camera-outline" size={48} color={Colors.onSurfaceVariant} style={{ marginBottom: 20 }} />
        <Text style={styles.deniedTitle}>Camera Access Required</Text>
        <Text style={styles.deniedBody}>Grant camera permission to scan QR codes.</Text>
        <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
          <Text style={styles.grantBtnText}>GRANT PERMISSION</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
          <Text style={styles.backLinkText}>← Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AmbienceLayer variant="send" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scan QR</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Instruction */}
      <Text style={styles.instruction}>Point camera at receiver's wallet QR code</Text>

      {/* Camera viewport */}
      <View style={styles.viewportWrapper}>
        <CameraView
          style={styles.camera}
          onBarcodeScanned={scanned ? undefined : handleBarcode}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        />

        {/* Corner guides */}
        <View style={[styles.corner, styles.tl]} />
        <View style={[styles.corner, styles.tr]} />
        <View style={[styles.corner, styles.bl]} />
        <View style={[styles.corner, styles.br]} />

        {/* Success overlay */}
        {scanned && (
          <View style={styles.successOverlay}>
            <Ionicons name="checkmark-circle" size={64} color={Colors.primary} />
            <Text style={styles.successText}>Address captured</Text>
          </View>
        )}

        {/* Error toast */}
        {error && (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      {/* Amount reminder */}
      <View style={styles.amountBadge}>
        <Text style={styles.amountLabel}>SENDING</Text>
        <Text style={styles.amountValue}>Ξ {amount}</Text>
      </View>

      <Text style={styles.hint}>
        Ask the receiver to open the <Text style={{ color: Colors.primary }}>Receive</Text> screen and show their QR code
      </Text>
    </View>
  );
}

const CORNER = 24;
const BORDER = 3;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,229,204,0.08)',
  },
  backBtn: { width: 40, height: 40, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primaryContainer,
    letterSpacing: -0.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  instruction: {
    textAlign: 'center',
    color: Colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginVertical: 16,
    paddingHorizontal: 24,
  },
  viewportWrapper: {
    marginHorizontal: 32,
    borderRadius: 20,
    overflow: 'hidden',
    aspectRatio: 1,
    backgroundColor: '#000',
    position: 'relative',
  },
  camera: { ...StyleSheet.absoluteFillObject },
  // Corner guides
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: Colors.primary,
  },
  tl: { top: 0, left: 0, borderTopWidth: BORDER, borderLeftWidth: BORDER, borderTopLeftRadius: 8 },
  tr: { top: 0, right: 0, borderTopWidth: BORDER, borderRightWidth: BORDER, borderTopRightRadius: 8 },
  bl: { bottom: 0, left: 0, borderBottomWidth: BORDER, borderLeftWidth: BORDER, borderBottomLeftRadius: 8 },
  br: { bottom: 0, right: 0, borderBottomWidth: BORDER, borderRightWidth: BORDER, borderBottomRightRadius: 8 },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  successText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  errorOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255,80,80,0.88)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  errorText: { color: '#fff', fontSize: 13, fontFamily: 'Inter_500Medium', textAlign: 'center' },
  amountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 24,
  },
  amountLabel: {
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    letterSpacing: 2,
    fontFamily: 'Inter_400Regular',
  },
  amountValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.onSurface,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  hint: {
    textAlign: 'center',
    color: 'rgba(185,202,197,0.45)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 16,
    paddingHorizontal: 32,
    lineHeight: 18,
  },
  infoText: { color: Colors.onSurfaceVariant, textAlign: 'center', marginTop: 40, fontFamily: 'Inter_400Regular' },
  deniedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.onSurface,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 8,
  },
  deniedBody: {
    fontSize: 14,
    color: Colors.onSurfaceVariant,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    paddingHorizontal: 40,
    marginBottom: 24,
  },
  grantBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  grantBtnText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 1.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  backLink: { marginTop: 16 },
  backLinkText: { color: Colors.onSurfaceVariant, fontFamily: 'Inter_400Regular', fontSize: 14 },
});
