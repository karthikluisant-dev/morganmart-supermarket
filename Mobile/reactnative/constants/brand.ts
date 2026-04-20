export const colors = {
  brand: {
    50: '#f2faf0',
    100: '#dff3da',
    500: '#3d9e2a',
    600: '#2d7e1f',
    700: '#236018',
  },
  accent: '#f59e0b',
  text: '#0f172a',
  muted: '#64748b',
  divider: '#e2e8f0',
  bg: '#ffffff',
  altBg: '#f8fafc',
  error: '#dc2626',
  white: '#ffffff',
  black: '#000000',
} as const;

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  display: 'Poppins_600SemiBold',
  displayBold: 'Poppins_700Bold',
  displayBlack: 'Poppins_800ExtraBold',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;
