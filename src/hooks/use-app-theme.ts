import { SessionPalette, type ThemePalette } from '@/theme/tokens';

export function useAppTheme(): ThemePalette {
  return SessionPalette;
}
