import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { AppRadii, AppSpacing } from '@/theme/tokens';

export interface CalmCardProps {
  children: ReactNode;
  elevated?: boolean;
  style?: ViewStyle;
}

export function CalmCard({
  children,
  elevated = false,
  style,
}: CalmCardProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? theme.surfaceElevated : theme.surface,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: AppRadii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.xl,
    gap: AppSpacing.sm,
  },
});
