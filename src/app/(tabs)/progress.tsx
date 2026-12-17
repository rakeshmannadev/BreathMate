import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ProgressView } from '@/features/progress/ProgressView';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useHistoryStore } from '@/stores/history.store';
import { AppSpacing, AppTypography } from '@/theme/tokens';

export default function ProgressScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const sessions = useHistoryStore((s) => s.sessions);
  const hydrated = useHistoryStore((s) => s.hydrated);
  const loading = useHistoryStore((s) => s.loading);
  const error = useHistoryStore((s) => s.error);
  const hydrate = useHistoryStore((s) => s.hydrate);

  useEffect(() => {
    if (!hydrated && !loading) {
      void hydrate();
    }
  }, [hydrate, hydrated, loading]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>HISTORY</Text>
        <Text style={[styles.title, { color: theme.text }]}>Your progress</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Calculated locally from your completed sessions on this device.
        </Text>
      </View>

      <ProgressView
        sessions={sessions}
        loading={loading}
        error={error}
        onRetry={() => void hydrate()}
        onBrowseTechniques={() => router.push('/(tabs)/explore')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: AppSpacing.xs,
  },
  eyebrow: {
    ...AppTypography.label,
    letterSpacing: 1.2,
  },
  title: {
    ...AppTypography.hero,
  },
  subtitle: {
    ...AppTypography.body,
  },
});
