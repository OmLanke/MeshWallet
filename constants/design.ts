// Design system tokens — "The Vault Architect" industrial utility theme
// Based on DESIGN.md: tonal layering, no-line rule, Signal Blue + Alert Amber

export const Colors = {
  // Backgrounds — tonal stack (deepest → surface → elevated)
  bg:    '#09121F',   // surface_container_lowest — app background
  card:  '#111827',   // surface_container — primary card level
  card2: '#172032',   // surface_container_high — elevated cards / inputs
  card3: '#1E2A3F',   // surface_container_highest — innermost elements

  // Borders (ghost borders only — outline_variant at ~15% opacity)
  border: '#1E2D45',  // subtle ghost border when absolutely needed
  borderFaint: '#162030', // near-invisible separator

  // Primary signals
  blue:   '#2563EB',  // primary_container — Signal Blue (CTAs, active states)
  blueLight: '#3B82F6', // lighter blue for text/icons on dark bg
  blueFill: '#0D1F3C', // tinted bg for blue-state items

  orange: '#F59E0B',  // secondary_container — Alert Amber (queued/pending)
  orangeFill: '#1C1407', // tinted bg for orange-state items
  orangeDark: '#EE9800', // slightly darker amber

  green:  '#10B981',  // confirmed/success
  greenFill: '#0D2B20',
  red:    '#EF4444',  // failed/error

  // Text
  textPrimary:   '#FFFFFF',
  textSecondary: '#94A3B8',
  textTertiary:  '#475569',
  textMuted:     '#2D3F55',
};

export const Fonts = {
  // Space Grotesk — display, headlines, large numbers
  displayLg:   { fontFamily: 'SpaceGrotesk_700Bold',    fontSize: 36, lineHeight: 42 },
  displayMd:   { fontFamily: 'SpaceGrotesk_700Bold',    fontSize: 28, lineHeight: 34 },
  headlineLg:  { fontFamily: 'SpaceGrotesk_700Bold',    fontSize: 22, lineHeight: 28 },
  headlineMd:  { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 18, lineHeight: 24 },
  headlineSm:  { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, lineHeight: 20 },
  titleLg:     { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 13, lineHeight: 18 },

  // Inter — body, labels, metadata
  bodyLg:      { fontFamily: 'Inter_400Regular',  fontSize: 15, lineHeight: 22 },
  bodyMd:      { fontFamily: 'Inter_400Regular',  fontSize: 13, lineHeight: 20 },
  bodySm:      { fontFamily: 'Inter_400Regular',  fontSize: 11, lineHeight: 16 },
  labelLg:     { fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16 },
  labelMd:     { fontFamily: 'Inter_700Bold',     fontSize: 10, lineHeight: 14, letterSpacing: 1.2 },
  labelSm:     { fontFamily: 'Inter_600SemiBold', fontSize: 9,  lineHeight: 12, letterSpacing: 1.5 },
  mono:        { fontFamily: 'Inter_400Regular',  fontSize: 11, lineHeight: 16 },
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

// Status badge colors
export const StatusColors: Record<string, string> = {
  QUEUED_LOCAL:     Colors.textTertiary,
  IN_MESH:          Colors.orange,
  GATEWAY_RECEIVED: Colors.blueLight,
  BROADCAST:        Colors.blueLight,
  CONFIRMED:        Colors.green,
  FAILED:           Colors.red,
};

export const StatusLabels: Record<string, string> = {
  QUEUED_LOCAL:     'QUEUED LOCAL',
  IN_MESH:          'MESH PENDING • BROADCAST SEARCHING...',
  GATEWAY_RECEIVED: 'SYNCED • VERIFIED',
  BROADCAST:        'SYNCED • VERIFIED',
  CONFIRMED:        'SYNCED • VERIFIED BY NODES',
  FAILED:           'FAILED',
};
