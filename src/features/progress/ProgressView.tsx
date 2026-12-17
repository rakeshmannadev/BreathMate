import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { WeeklyPracticeChart } from '@/components/charts/WeeklyPracticeChart';
import { CalmCard } from '@/components/common/CalmCard';
import {
  EmptyStateView,
  ErrorStateView,
  LoadingStateView,
} from '@/components/common/StateViews';
import { calculateProgressSummary } from '@/domain/progress/streaks';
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
        completed session (ending today or yesterday).
      </Text>

      <WeeklyPracticeChart days={summary.weeklyDays} />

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
});
