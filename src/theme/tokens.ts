import { Platform } from 'react-native';

export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  danger: string;
  dangerSoft: string;
  tabBar: string;
  tabInactive: string;
}

export const SessionPalette: ThemePalette = {
  mode: 'dark',
  background: '#121013',
  surface: '#1A171B',
  surfaceElevated: '#221E24',
  surfaceMuted: '#2C272E',
  border: '#38323A',
  text: '#F7F2F4',
  textSecondary: '#C9BFC4',
  textMuted: '#93888E',
  accent: '#FFB4AB',
  accentSoft: '#812D26',
  accentText: '#690005',
  danger: '#FFB4AB',
  dangerSoft: '#690005',
  tabBar: '#1A171B',
  tabInactive: '#93888E',
};

export const LightPalette: ThemePalette = SessionPalette;

export const DarkPalette: ThemePalette = SessionPalette;

export const AppSpacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const AppRadii = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
  pill: 9999,
} as const;

export const AppTypography = {
  hero: { fontSize: 32, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '600' as const, letterSpacing: -0.3 },
  subtitle: { fontSize: 20, lineHeight: 26, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  bodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  label: { fontSize: 14, lineHeight: 18, fontWeight: '500' as const },
  fontFamilySans: Platform.select({
    ios: 'system-ui',
    default: 'sans-serif',
  }),
};

export const MIN_TOUCH_TARGET = 48;
export const MAX_CONTENT_WIDTH = 720;
