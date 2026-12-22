import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { WeeklyPracticeChart } from '@/components/charts/WeeklyPracticeChart';
import { CalmCard } from '@/components/common/CalmCard';
import {
  EmptyStateView,
  ErrorStateView,
  LoadingStateView,
} from '@/components/common/StateViews';
import { MochiCompanion } from '@/components/companion/MochiCompanion';
import {
  calculateSparksFromSessions,
  getNextSanctuaryItem,
  getUnlockedSanctuaryItems,
} from '@/domain/companion/companion';
import {
  evaluateMilestones,
  evaluateWeeklyQuests,
} from '@/domain/progress/milestones';
import {
  buildHeatmapDays,
  calculateMoodInsights,
  calculateProgressSummary,
} from '@/domain/progress/streaks';
import { getLocalDayInfo } from '@/domain/sessions/sessionRecord';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { BreathingSessionRecord } from '@/storage';
import { AppRadii, AppSpacing, AppTypography } from '@/theme/tokens';

export function formatPracticeDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${secs}s`;
}

const STATUS_LABELS: Record<BreathingSessionRecord['status'], string> = {
  completed: 'Completed',
  'ended-early': 'Ended early',
  interrupted: 'Interrupted',
};

export interface ProgressViewProps {
  sessions: readonly BreathingSessionRecord[];
  loading: boolean;
  error: string | null;
  todayKey?: string;
  onRetry?: () => void;
  onBrowseTechniques: () => void;
}

export function ProgressView({
  sessions,
  loading,
  error,
  todayKey,
  onRetry,
  onBrowseTechniques,
}: ProgressViewProps) {
  const theme = useAppTheme();
  const [fallbackTodayKey] = useState(
    () => getLocalDayInfo(Date.now()).localDayKey
  );
  const resolvedTodayKey = todayKey ?? fallbackTodayKey;

  const summary = useMemo(
    () => calculateProgressSummary(sessions, resolvedTodayKey),
    [resolvedTodayKey, sessions]
  );
  const heatmapDays = useMemo(
    () => buildHeatmapDays(sessions, resolvedTodayKey, 30),
    [resolvedTodayKey, sessions]
  );
  const moodInsights = useMemo(
    () => calculateMoodInsights(sessions),
    [sessions]
  );
  const sparks = useMemo(
    () => calculateSparksFromSessions(sessions),
    [sessions]
  );
  const unlockedSanctuary = useMemo(
    () => getUnlockedSanctuaryItems(sparks),
    [sparks]
  );
  const nextSanctuary = useMemo(
    () => getNextSanctuaryItem(sparks),
    [sparks]
  );
  const weeklyQuests = useMemo(
    () => evaluateWeeklyQuests(sessions, resolvedTodayKey),
    [resolvedTodayKey, sessions]
  );
  const milestones = useMemo(
    () => evaluateMilestones(sessions, resolvedTodayKey),
    [resolvedTodayKey, sessions]
  );

  if (loading && sessions.length === 0) {
    return <LoadingStateView message="Loading your practice history…" />;
  }

  if (error) {
    return (
      <ErrorStateView
        title="Unable to load history"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (sessions.length === 0) {
    return (
      <EmptyStateView
        title="No sessions recorded yet"
        description="Complete a guided breathing session to see your practice history, total time, weekly chart, and daily streak here."
        actionLabel="Browse techniques"
        onAction={onBrowseTechniques}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.statsGrid}>
        <CalmCard elevated style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {summary.totalCompletedSessions}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Completed sessions
          </Text>
        </CalmCard>

        <CalmCard elevated style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {formatPracticeDuration(summary.totalCompletedSeconds)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Total completed time
          </Text>
        </CalmCard>

        <CalmCard elevated style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.accent }]}>
            {summary.currentStreak}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Current streak (days)
          </Text>
        </CalmCard>

        <CalmCard elevated style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {summary.longestStreak}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Longest streak (days)
          </Text>
        </CalmCard>
      </View>

      <Text style={[styles.streakNote, { color: theme.textMuted }]}>
        A streak counts consecutive local calendar days with at least one
        completed session. Every 7 practiced days earns a Rest Day Shield
        (currently {summary.restDayTokens} ready
        {summary.restDayUsed ? ', 1 protecting your streak' : ''}).
      </Text>

      <WeeklyPracticeChart days={summary.weeklyDays} />

      <CalmCard style={styles.heatmapCard}>
        <View style={styles.heatmapHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Last 30 days
          </Text>
          <Text style={[styles.heatmapMeta, { color: theme.textSecondary }]}>
            {heatmapDays.filter((d) => d.level > 0).length} active days
          </Text>
        </View>
        <View style={styles.heatmapGrid}>
          {heatmapDays.map((day) => {
            const bgColor =
              day.level === 0
                ? theme.surfaceMuted
                : day.level === 1
                  ? theme.accentSoft
                  : theme.accent;
            const opacity = day.level === 2 ? 0.65 : 1;
            return (
              <View
                key={day.dayKey}
                accessible
                accessibilityLabel={`${day.dayKey}: ${day.completedSessions} sessions`}
                style={[
                  styles.heatmapCell,
                  { backgroundColor: bgColor, opacity },
                ]}
              />
            );
          })}
        </View>
      </CalmCard>

      {moodInsights.totalCheckIns > 0 ? (
        <CalmCard elevated style={styles.insightsCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            What works best for you
          </Text>
          <Text style={[styles.insightsBody, { color: theme.textSecondary }]}>
            {moodInsights.improvedPercent}% of your{' '}
            {moodInsights.totalCheckIns} mood check-ins ended calmer than they
            started.
          </Text>
          {moodInsights.topTechnique ? (
            <View
              style={[
                styles.topTechniquePill,
                { backgroundColor: theme.accentSoft },
              ]}
            >
              <Text style={[styles.topTechniqueText, { color: theme.accent }]}>
                Top calmer: {moodInsights.topTechnique.techniqueName} (
                {moodInsights.topTechnique.improvedPercent}% calmer)
              </Text>
            </View>
          ) : null}
        </CalmCard>
      ) : null}

      <CalmCard elevated style={styles.insightsCard}>
        <View style={styles.sanctuaryHeader}>
          <MochiCompanion
            mood="Calm"
            sparks={sparks}
            size={52}
            backgroundColor={theme.surfaceMuted}
          />
          <View style={styles.sanctuaryCopy}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Mochi’s Sanctuary · {sparks} Sparks
            </Text>
            <Text style={[styles.heatmapMeta, { color: theme.textSecondary }]}>
              {nextSanctuary
                ? `${nextSanctuary.requiredSparks - sparks} more sparks to unlock ${nextSanctuary.label}`
                : 'All sanctuary accents unlocked'}
            </Text>
          </View>
        </View>
        <View style={styles.badgesRow}>
          {unlockedSanctuary.map((item) => (
            <View
              key={item.id}
              style={[styles.badgePill, { backgroundColor: theme.accentSoft }]}
            >
              <Text style={[styles.topTechniqueText, { color: theme.accent }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      </CalmCard>

      <CalmCard style={styles.insightsCard}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Weekly gentle quests
        </Text>
        {weeklyQuests.map((quest) => (
          <View key={quest.id} style={styles.questRow}>
            <Text style={[styles.questTitle, { color: theme.text }]}>
              {quest.title}
            </Text>
            <Text
              style={[
                styles.questProgress,
                { color: quest.completed ? theme.accent : theme.textSecondary },
              ]}
            >
              {quest.completed ? 'Done' : `${quest.current}/${quest.target}`}
            </Text>
          </View>
        ))}
      </CalmCard>

      <CalmCard style={styles.insightsCard}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Milestones
        </Text>
        <View style={styles.badgesRow}>
          {milestones.map((badge) => (
            <View
              key={badge.id}
              style={[
                styles.badgePill,
                {
                  backgroundColor: badge.unlocked
                    ? theme.accentSoft
                    : theme.surfaceMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.topTechniqueText,
                  { color: badge.unlocked ? theme.accent : theme.textMuted },
                ]}
              >
                {badge.title}
              </Text>
            </View>
          ))}
        </View>
      </CalmCard>

      <View style={styles.historySection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Recent sessions
        </Text>
        {sessions.slice(0, 20).map((session) => (
          <CalmCard key={session.id}>
            <View style={styles.sessionTop}>
              <Text style={[styles.sessionName, { color: theme.text }]}>
                {session.techniqueNameSnapshot}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      session.status === 'completed'
                        ? theme.accentSoft
                        : theme.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        session.status === 'completed'
                          ? theme.accent
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {STATUS_LABELS[session.status]}
                </Text>
              </View>
            </View>
            <Text style={[styles.sessionMeta, { color: theme.textSecondary }]}>
              {session.localDayKey} ·{' '}
              {formatPracticeDuration(session.actualDurationSeconds)} ·{' '}
              {session.completedCycles} cycles
              {session.moodBefore && session.moodAfter
                ? ` · ${session.moodBefore} → ${session.moodAfter}`
                : session.moodAfter
                  ? ` · Felt ${session.moodAfter}`
                  : ''}
            </Text>
          </CalmCard>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: AppSpacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
  },
  statCard: {
    width: '48.5%',
    minWidth: 140,
    flexGrow: 1,
    gap: AppSpacing.xs,
  },
  statValue: {
    ...AppTypography.title,
  },
  statLabel: {
    ...AppTypography.caption,
  },
  streakNote: {
    ...AppTypography.caption,
  },
  historySection: {
    gap: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  sessionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: AppSpacing.sm,
  },
  sessionName: {
    ...AppTypography.bodyMedium,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    borderRadius: AppRadii.pill,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: AppSpacing.xs,
  },
  statusText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  sessionMeta: {
    ...AppTypography.caption,
  },
  heatmapCard: {
    gap: AppSpacing.sm,
  },
  heatmapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heatmapMeta: {
    ...AppTypography.caption,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatmapCell: {
    width: '8.5%',
    aspectRatio: 1,
    borderRadius: 6,
  },
  insightsCard: {
    gap: AppSpacing.sm,
  },
  insightsBody: {
    ...AppTypography.body,
  },
  topTechniquePill: {
    borderRadius: AppRadii.md,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.xs,
    alignSelf: 'flex-start',
  },
  topTechniqueText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  sanctuaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  sanctuaryCopy: {
    flex: 1,
    gap: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.xs,
  },
  badgePill: {
    borderRadius: AppRadii.pill,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 5,
  },
  questRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  questTitle: {
    ...AppTypography.body,
    flex: 1,
  },
  questProgress: {
    ...AppTypography.label,
    fontVariant: ['tabular-nums'],
  },
});
