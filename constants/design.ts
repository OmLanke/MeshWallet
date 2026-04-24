export const Colors = {
  background: '#0A0A0F',
  surface: '#131318',
  surfaceContainerLowest: '#0E0E13',
  surfaceContainerLow: '#1B1B20',
  surfaceContainer: '#1F1F25',
  surfaceContainerHigh: '#2A292F',
  surfaceContainerHighest: '#35343A',
  primary: '#71FFE8',
  primaryContainer: '#00E5CC',
  onPrimary: '#003730',
  onPrimaryContainer: '#006256',
  secondary: '#C9BFFF',
  secondaryContainer: '#4720CA',
  onSecondary: '#2E009C',
  onSecondaryContainer: '#BAAEFF',
  onSurface: '#E4E1E9',
  onSurfaceVariant: '#B9CAC5',
  onBackground: '#E4E1E9',
  outline: '#849490',
  outlineVariant: '#3B4A46',
  tertiary: '#F9BC48',
  tertiaryFixedDim: '#F9BC48',
  error: '#FF4B4B',
  white15: 'rgba(255,255,255,0.15)',
  white5: 'rgba(255,255,255,0.05)',
  white10: 'rgba(255,255,255,0.10)',
  primaryGlow: 'rgba(0,229,204,0.15)',
  primaryGlow30: 'rgba(0,229,204,0.30)',
} as const;

export const Fonts = {
  display: 'SpaceGrotesk_700Bold',
  headline: 'SpaceGrotesk_500Medium',
  headlineLight: 'SpaceGrotesk_300Light',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const StatusColors: Record<string, string> = {
  QUEUED_LOCAL: Colors.tertiary,
  IN_MESH: Colors.secondary,
  GATEWAY_RECEIVED: Colors.primaryContainer,
  BROADCAST: Colors.primary,
  CONFIRMED: Colors.primary,
  FAILED: Colors.error,
  // legacy UI statuses
  sent: Colors.error,
  received: Colors.primaryContainer,
  pending: Colors.tertiary,
  internal: Colors.onSurfaceVariant,
  settled: Colors.primary,
};

export const StatusLabels: Record<string, string> = {
  QUEUED_LOCAL: 'Queued',
  IN_MESH: 'In Mesh',
  GATEWAY_RECEIVED: 'Received',
  BROADCAST: 'Broadcast',
  CONFIRMED: 'Confirmed',
  FAILED: 'Failed',
  sent: 'Sent',
  received: 'Received',
  pending: 'Pending',
  internal: 'Internal',
  settled: 'Settled',
};
