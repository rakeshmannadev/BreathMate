import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { PrimaryButton } from '@/components/common/Buttons';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorStateView } from '@/components/common/StateViews';
import type { BreathingTechnique } from '@/domain/breathing/types';
import { calculateProgressSummary } from '@/domain/progress/streaks';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { BreathingSessionRecord, MoodFeel } from '@/storage/models';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';
import {
  pickRecommendedTechnique,
  pickTechniqueForMood,
} from './homeHelpers';

const CATEGORY_LABELS: Record<BreathingTechnique['category'], string> = {
  beginner: 'Relaxation',
  relaxation: 'Stress relief',
  'wind-down': 'Wind Down',
  focus: 'Focus & energy',
};

export interface HomeViewProps {
  sessions: readonly BreathingSessionRecord[];
  techniques: readonly BreathingTechnique[];
  favoriteTechniques: readonly BreathingTechnique[];
  dailyGoalMinutes: number;
  defaultDurationMinutes: number;
  todayKey: string;
  currentHour: number;
  userName?: string;
  userAge?: number;
  initialMood?: MoodFeel;
  catalogError?: string | null;
  onStartSession: (slug: string, minutes: number) => void;
  onOpenTechnique: (slug: string) => void;
  onToggleFavorite: (techniqueId: string) => void;
  onOpenProgress: () => void;
  onOpenExplore: () => void;
}

export function HomeView({
  sessions,
  techniques,
  favoriteTechniques,
  dailyGoalMinutes,
  defaultDurationMinutes,
  todayKey,
  currentHour,
  userName,
  initialMood,
  catalogError,
  onStartSession,
  onOpenTechnique,
  onToggleFavorite,
  onOpenProgress,
  onOpenExplore,
}: HomeViewProps) {
  const theme = useAppTheme();
  const summary = calculateProgressSummary(sessions, todayKey);
  const recommendedPick = pickRecommendedTechnique(
    techniques,
    sessions,
    currentHour
  );
  const [moodOverride, setMoodOverride] = useState<MoodFeel | null>(null);
  const selectedMood = moodOverride ?? initialMood ?? 'Stressed';

  const trimmedName = userName?.trim();
  const greetingText = trimmedName ? `Hello, ${trimmedName}!` : 'Hello!';
  const avatarInitial = trimmedName
    ? trimmedName.charAt(0).toUpperCase()
    : 'M';

  const moodPick = pickTechniqueForMood(techniques, selectedMood);
  const featuredTechnique = moodPick?.technique ?? recommendedPick?.technique;
  const featuredMinutes = featuredTechnique
    ? featuredTechnique.estimatedMinutes.includes(defaultDurationMinutes)
      ? defaultDurationMinutes
      : (featuredTechnique.estimatedMinutes[0] ?? 3)
    : defaultDurationMinutes;
  const cycleDurationSeconds = featuredTechnique
    ? featuredTechnique.cycle.phases.reduce(
        (total, phase) => total + phase.durationSeconds,
        0
      )
    : 0;
  const guidedCycles =
    cycleDurationSeconds > 0
      ? Math.max(1, Math.round((featuredMinutes * 60) / cycleDurationSeconds))
      : 6;
  const [catalogFilter, setCatalogFilter] = useState<
    'all' | 'stress' | 'focus'
  >('all');

  const mochiNotes: Record<MoodFeel, string> = {
    Calm: 'Nice and steady. Keep that ease with Gentle Paced Breathing.',
    Stressed: "Long day? Let's slow your pulse with 4-7-8 calm.",
    Tired: 'Sleepy paws! Try Gentle Paced Breathing for a soft lift.',
    Focused: 'Sharp mind! Box Breathing keeps your clarity locked in.',
    Anxious: 'Safe here. Try Extended Exhale at your own pace.',
  };

  const filteredTechniques = useMemo(() => {
    if (catalogFilter === 'all') return techniques;
    if (catalogFilter === 'stress') {
      return techniques.filter((technique) =>
        technique.category === 'relaxation' ||
        technique.category === 'wind-down' ||
        technique.category === 'beginner'
      );
    }
    return techniques.filter((technique) =>
      technique.category === 'focus'
    );
  }, [catalogFilter, techniques]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.hello, { color: theme.textSecondary }]}>
            {greetingText}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            How do you feel today?
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={onOpenProgress}
            style={[styles.headerButton, {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }]}
          >
            <SymbolView
              name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
              tintColor={theme.text}
              size={20}
            />
            <View style={styles.notificationDot} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open progress"
            onPress={onOpenProgress}
            style={[styles.avatar, {
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.border,
            }]}
          >
            <Text style={[styles.avatarText, { color: theme.text }]}>
              {avatarInitial}
            </Text>
          </Pressable>
        </View>
      </View>

      {catalogError ? (
        <ErrorStateView title="Catalogue unavailable" message={catalogError} />
      ) : null}

      <View style={styles.moodRow} accessibilityRole="toolbar">
        {([
          ['Calm', 'sentiment_satisfied', 'face.smiling'],
          ['Stressed', 'sentiment_stressed', 'exclamationmark.circle'],
          ['Tired', 'bedtime', 'moon.zzz'],
          ['Focused', 'target', 'target'],
          ['Anxious', 'pulse_alert', 'bolt.heart'],
        ] as const).map(([mood, icon, iosIcon]) => {
          const selected = selectedMood === mood;
          return (
            <Pressable
              key={mood}
              accessibilityRole="button"
              accessibilityLabel={mood}
              accessibilityState={{ selected }}
              onPress={() => setMoodOverride(mood)}
              style={styles.moodButton}
            >
              <View style={[styles.moodCircle, {
                backgroundColor: selected ? '#FFFFFF' : theme.surface,
                borderColor: selected ? '#FFFFFF' : theme.border,
              }]}>
                <SymbolView
                  name={{ ios: iosIcon, android: icon, web: icon }}
                  tintColor={selected ? '#161317' : theme.textSecondary}
                  size={20}
                />
              </View>
              <Text style={[styles.moodLabel, {
                color: selected ? theme.text : theme.textSecondary,
              }]}>
                {mood}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.mochiRow}>
        <View style={[styles.mochiAvatar, { backgroundColor: theme.surface }]}>
          <Svg width={58} height={58} viewBox="0 0 80 80" accessibilityLabel="Mochi">
            <Path d="M18 31L15 13l16 12M62 31l3-18-16 12" fill="#FFF5F0" />
            <Ellipse cx="40" cy="43" rx="28" ry="24" fill="#FFF5F0" />
            <Ellipse cx="40" cy="52" rx="16" ry="10" fill="#FFE4DC" />
            <Path d="M28 40q5 5 10 0M42 40q5 5 10 0" fill="none" stroke="#271816" strokeWidth="2" strokeLinecap="round" />
            <Ellipse cx="40" cy="46" rx="3" ry="2" fill="#D9382E" />
          </Svg>
        </View>
        <Text style={[styles.mochiNote, { color: theme.textSecondary }]}>
          Mochi says: &quot;{mochiNotes[selectedMood]}&quot;
        </Text>
      </View>

      {featuredTechnique ? (
        <View style={[styles.featuredCard, {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        }]}>
          <View style={styles.featuredHeader}>
            <View style={styles.featuredCopy}>
              <Text style={[styles.featuredTitle, { color: theme.text }]}>
                {featuredTechnique.name}
              </Text>
              <Text style={[styles.featuredReason, { color: theme.textSecondary }]}>
                Recommended for {selectedMood}
              </Text>
            </View>
            <View style={[styles.cadencePill, {
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.border,
            }]}>
              <Text style={[styles.cadenceText, { color: theme.accent }]}>
                {featuredTechnique.slug === 'four-seven-eight'
                  ? '4 · 7 · 8'
                  : featuredTechnique.cycle.phases
                      .map((phase) => phase.durationSeconds)
                      .join(' · ')}
              </Text>
            </View>
          </View>

          <View style={styles.featuredMetric}>
            <View>
              <Text style={[styles.featuredMinutes, { color: theme.text }]}>
                {featuredMinutes} min
              </Text>
              <Text style={[styles.featuredCycles, { color: theme.textSecondary }]}>
                {guidedCycles} guided cycles with Mochi
              </Text>
            </View>
            <View style={styles.cadenceArc} />
          </View>

          <View style={styles.featuredActions}>
            <PrimaryButton
              label="Begin session"
              style={styles.beginButton}
              onPress={() => onStartSession(
                featuredTechnique.slug,
                featuredMinutes
              )}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Streak, ${summary.currentStreak} days`}
              onPress={onOpenProgress}
              style={[styles.streakButton, {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              }]}
            >
              <Text style={[styles.streakText, { color: theme.text }]}>
                Streak · {summary.currentStreak}d
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.catalogSection}>
        <View style={styles.catalogHeader}>
          <Text style={[styles.catalogTitle, { color: theme.text }]}>
            Breathing catalog
          </Text>
          <Text style={[styles.catalogCount, { color: theme.textSecondary }]}>
            {techniques.length} techniques
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filters}>
            {[
              ['all', 'All'],
              ['stress', 'Stress relief'],
              ['focus', 'Focus & energy'],
            ].map(([value, label]) => {
              const selected = catalogFilter === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setCatalogFilter(
                    value as 'all' | 'stress' | 'focus'
                  )}
                  style={[styles.filterChip, {
                    backgroundColor: selected ? '#FFFFFF' : theme.surface,
                    borderColor: selected ? '#FFFFFF' : theme.border,
                  }]}
                >
                  <Text style={[styles.filterText, {
                    color: selected ? '#161317' : theme.textSecondary,
                  }]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.catalogList}>
          {filteredTechniques.map((technique) => (
            <Pressable
              key={technique.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${technique.name}`}
              onPress={() => onOpenTechnique(technique.slug)}
              style={[styles.catalogItem, {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }]}
            >
              <View style={[styles.catalogIcon, { backgroundColor: theme.surfaceMuted }]}>
                <SymbolView
                  name={{
                    ios: technique.category === 'focus' ? 'square.grid.2x2' : 'wind',
                    android: technique.category === 'focus' ? 'grid_view' : 'air',
                    web: technique.category === 'focus' ? 'grid_view' : 'air',
                  }}
                  tintColor={
                    technique.category === 'focus' ? '#6DD6E2' : theme.accent
                  }
                  size={20}
                />
              </View>
              <View style={styles.catalogCopy}>
                <Text style={[styles.catalogItemTitle, { color: theme.text }]}>
                  {technique.name}
                </Text>
                <Text style={[styles.catalogItemMeta, { color: theme.textSecondary }]}>
                  {CATEGORY_LABELS[technique.category]} ·{' '}
                  {technique.estimatedMinutes[0] ?? 3} min
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'play.circle', android: 'play_circle', web: 'play_circle' }}
                tintColor={theme.textSecondary}
                size={24}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: AppSpacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.sm,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D9382E',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...AppTypography.title,
  },
  hello: {
    ...AppTypography.body,
  },
  title: {
    ...AppTypography.title,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: AppSpacing.sm,
  },
  moodButton: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  moodCircle: {
    width: 48,
    height: 48,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodLabel: {
    ...AppTypography.label,
    fontSize: 12,
  },
  mochiRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  mochiAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mochiFace: {
    color: '#FFB4AB',
    fontSize: 26,
    lineHeight: 30,
  },
  mochiNote: {
    flex: 1,
    ...AppTypography.body,
  },
  featuredCard: {
    borderRadius: AppRadii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.lg,
    gap: AppSpacing.lg,
  },
  featuredHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: AppSpacing.sm,
  },
  featuredCopy: {
    flex: 1,
    gap: 4,
  },
  featuredTitle: {
    ...AppTypography.title,
  },
  featuredReason: {
    ...AppTypography.label,
  },
  cadencePill: {
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 4,
  },
  cadenceText: {
    ...AppTypography.label,
    fontVariant: ['tabular-nums'],
  },
  featuredMetric: {
    minHeight: 68,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featuredMinutes: {
    ...AppTypography.hero,
  },
  featuredCycles: {
    ...AppTypography.body,
  },
  cadenceArc: {
    width: 112,
    height: 64,
    borderTopWidth: 6,
    borderRightWidth: 6,
    borderColor: '#38323A',
    borderTopRightRadius: 56,
  },
  featuredActions: {
    flexDirection: 'row',
    gap: AppSpacing.sm,
  },
  beginButton: {
    flex: 1,
  },
  streakButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakText: {
    ...AppTypography.label,
  },
  catalogSection: {
    gap: AppSpacing.md,
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catalogTitle: {
    ...AppTypography.subtitle,
  },
  catalogCount: {
    ...AppTypography.label,
  },
  filters: {
    flexDirection: 'row',
    gap: AppSpacing.sm,
  },
  filterChip: {
    minHeight: 40,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    ...AppTypography.label,
  },
  catalogList: {
    gap: AppSpacing.sm,
  },
  catalogItem: {
    minHeight: 76,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  catalogIcon: {
    width: 40,
    height: 40,
    borderRadius: AppRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catalogCopy: {
    flex: 1,
    gap: 2,
  },
  catalogItemTitle: {
    ...AppTypography.subtitle,
    fontSize: 16,
  },
  catalogItemMeta: {
    ...AppTypography.label,
    fontSize: 12,
  },
});
