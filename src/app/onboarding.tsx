import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/common/Buttons';
import { CalmCard } from '@/components/common/CalmCard';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorStateView } from '@/components/common/StateViews';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { AppSpacing, AppTypography } from '@/theme/tokens';

const ONBOARDING_POINTS = [
  {
    title: 'Calm, guided pacing',
    body: 'Follow a gentle visual breathing guide with clear phase cues and an optional countdown.',
  },
  {
    title: 'Comfortable and unforced',
    body: 'Keep every breath natural. Breath holds are always optional—you can skip a hold, pause, or stop at any time.',
  },
  {
    title: 'Private and 100% on-device',
    body: 'No account is required. Your preferences, favourites, and practice history stay locally on your device.',
  },
] as const;

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const storeError = useOnboardingStore((s) => s.error);
  const [submitting, setSubmitting] = useState(false);

  const handleGetStarted = async () => {
    setSubmitting(true);
    const ok = await completeOnboarding();
    setSubmitting(false);
    if (ok) {
      router.replace('/(tabs)');
    }
  };

  return (
    <ScreenContainer contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>
          KEEP BREATHING
        </Text>
        <Text style={[styles.title, { color: theme.text }]}>
          A quiet space for guided breathing
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Take a few unhurried minutes whenever you need a gentle pause.
        </Text>
      </View>

      <View style={styles.cards}>
        {ONBOARDING_POINTS.map((item) => (
          <CalmCard key={item.title}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {item.title}
            </Text>
            <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
              {item.body}
            </Text>
          </CalmCard>
        ))}
      </View>

      <CalmCard elevated>
        <Text style={[styles.noticeTitle, { color: theme.text }]}>
          Wellness & safety note
        </Text>
        <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
          This app supports relaxation and mindful breathing practice and is not
          a medical tool. Stop and breathe normally if you ever feel dizzy or
          uncomfortable, and never practise while driving or operating
          machinery.
        </Text>
      </CalmCard>

      {storeError ? <ErrorStateView message={storeError} /> : null}

      <View style={styles.footer}>
        <PrimaryButton
          label={submitting ? 'Starting…' : 'Begin practice'}
          accessibilityLabel="Begin practice and enter the app"
          disabled={submitting}
          onPress={handleGetStarted}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingBottom: AppSpacing.xl,
  },
  header: {
    gap: AppSpacing.sm,
    paddingTop: AppSpacing.md,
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
  cards: {
    gap: AppSpacing.md,
  },
  cardTitle: {
    ...AppTypography.subtitle,
  },
  noticeTitle: {
    ...AppTypography.bodyMedium,
    fontWeight: '600',
  },
  cardBody: {
    ...AppTypography.caption,
  },
  footer: {
    paddingTop: AppSpacing.sm,
  },
});
