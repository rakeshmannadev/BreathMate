import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { AppSpacing, AppTypography } from '@/theme/tokens';

import { SecondaryButton } from './Buttons';
import { CalmCard } from './CalmCard';

export interface LoadingStateViewProps {
  message?: string;
}

export function LoadingStateView({
  message = 'Preparing your breathing space…',
}: LoadingStateViewProps) {
  const theme = useAppTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      style={[styles.centered, { backgroundColor: theme.background }]}
    >
      <ActivityIndicator size="large" color={theme.accent} />
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {message}
      </Text>
    </View>
  );
}

export interface EmptyStateViewProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyStateView({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateViewProps) {
  const theme = useAppTheme();

  return (
    <CalmCard elevated style={styles.card}>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.description, { color: theme.textSecondary }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <SecondaryButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </CalmCard>
  );
}

export interface ErrorStateViewProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorStateView({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try again',
  onRetry,
}: ErrorStateViewProps) {
  const theme = useAppTheme();

  return (
    <CalmCard
      style={{
        ...styles.card,
        backgroundColor: theme.dangerSoft,
        borderColor: theme.danger,
      }}
    >
      <Text style={[styles.title, { color: theme.danger }]}>{title}</Text>
      <Text style={[styles.description, { color: theme.text }]}>
        {message}
      </Text>
      {onRetry ? (
        <View style={styles.actionWrap}>
          <SecondaryButton
            label={retryLabel}
            accessibilityLabel={retryLabel}
            onPress={onRetry}
          />
        </View>
      ) : null}
    </CalmCard>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: AppSpacing.xl,
    gap: AppSpacing.md,
  },
  message: {
    ...AppTypography.body,
    textAlign: 'center',
  },
  card: {
    alignItems: 'flex-start',
  },
  title: {
    ...AppTypography.subtitle,
  },
  description: {
    ...AppTypography.body,
  },
  actionWrap: {
    marginTop: AppSpacing.sm,
  },
});
