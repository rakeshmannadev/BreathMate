import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CalmCard } from '@/components/common/CalmCard';
import { formatPracticeDuration } from '@/features/progress/ProgressView';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { BreathingSessionRecord } from '@/storage/models';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

import { formatRelativeDayLabel } from './homeHelpers';
import {
  CheckCircleIcon,
  ChevronRightIcon,
  PauseCircleIcon,
  PlayIcon,
  WindIcon,
} from './HomeIcons';

export interface RecentActivitiesSectionProps {
  sessions: readonly BreathingSessionRecord[];
  todayKey: string;
  onSeeAll: () => void;
  onPressSession: (session: BreathingSessionRecord) => void;
  onRepeatSession: (session: BreathingSessionRecord) => void;
}

const MAX_RECENT_ITEMS = 3;

export function RecentActivitiesSection({
  sessions,
  todayKey,
  onSeeAll,
  onPressSession,
  onRepeatSession,
}: RecentActivitiesSectionProps) {
  const theme = useAppTheme();
  const recentSessions = sessions.slice(0, MAX_RECENT_ITEMS);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Recent activity
        </Text>
        {sessions.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="See all recent activity"
            onPress={onSeeAll}
            style={({ pressed }) => [
              styles.seeAllButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.seeAllText, { color: theme.textSecondary }]}>
              See all
            </Text>
            <ChevronRightIcon size={15} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {recentSessions.length === 0 ? (
        <CalmCard style={styles.emptyCard}>
          <View style={styles.emptyRow}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <WindIcon size={18} color={theme.textSecondary} />
            </View>
            <View style={styles.emptyTextBlock}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No recent sessions yet
              </Text>
              <Text
                style={[styles.emptyBody, { color: theme.textSecondary }]}
              >
                Your completed and paused breathing sessions will appear here.
              </Text>
            </View>
          </View>
        </CalmCard>
      ) : (
        <CalmCard style={styles.listCard}>
          {recentSessions.map((session, index) => {
            const isCompleted = session.status === 'completed';
            const dayLabel = formatRelativeDayLabel(
              session.localDayKey,
              todayKey
            );
            const durationLabel = formatPracticeDuration(
              session.actualDurationSeconds
            );
            const isLast = index === recentSessions.length - 1;

            return (
              <View
                key={session.id}
                style={[
                  styles.rowContainer,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${session.techniqueNameSnapshot}, ${dayLabel}, ${durationLabel}, ${session.completedCycles} cycles`}
                  accessibilityHint="Opens technique details"
                  onPress={() => onPressSession(session)}
                  style={({ pressed }) => [
                    styles.rowMain,
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.statusIconWrap,
                      {
                        backgroundColor: isCompleted
                          ? theme.accentSoft
                          : theme.surfaceElevated,
                      },
                    ]}
                  >
                    {isCompleted ? (
                      <CheckCircleIcon size={18} color={theme.accent} />
                    ) : (
                      <PauseCircleIcon
                        size={18}
                        color={theme.textSecondary}
                      />
                    )}
                  </View>

                  <View style={styles.rowTextBlock}>
                    <Text
                      numberOfLines={1}
                      style={[styles.sessionName, { color: theme.text }]}
                    >
                      {session.techniqueNameSnapshot}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.sessionMeta,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {dayLabel} · {durationLabel} · {session.completedCycles}{' '}
                      {session.completedCycles === 1 ? 'cycle' : 'cycles'}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Repeat ${session.techniqueNameSnapshot}`}
                  accessibilityHint="Starts this breathing session again"
                  onPress={() => onRepeatSession(session)}
                  style={({ pressed }) => [
                    styles.repeatHit,
                    { opacity: pressed ? 0.72 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.repeatCircle,
                      {
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <PlayIcon size={14} color={theme.text} />
                  </View>
                </Pressable>
              </View>
            );
          })}
        </CalmCard>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: AppSpacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: AppSpacing.xs,
    justifyContent: 'center',
  },
  seeAllText: {
    ...AppTypography.caption,
    fontWeight: '600',
  },
  emptyCard: {
    paddingVertical: AppSpacing.lg,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  emptyIconWrap: {
    width: 40,
    height: 40,
    borderRadius: AppRadii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTextBlock: {
    flex: 1,
    gap: 2,
  },
  emptyTitle: {
    ...AppTypography.bodyMedium,
  },
  emptyBody: {
    ...AppTypography.caption,
  },
  listCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingLeft: AppSpacing.lg,
    paddingRight: AppSpacing.sm,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
    paddingVertical: AppSpacing.md,
  },
  statusIconWrap: {
    width: 36,
    height: 36,
    borderRadius: AppRadii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextBlock: {
    flex: 1,
    gap: 2,
  },
  sessionName: {
    ...AppTypography.bodyMedium,
    fontWeight: '600',
  },
  sessionMeta: {
    ...AppTypography.caption,
    fontVariant: ['tabular-nums'],
  },
  repeatHit: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatCircle: {
    width: 34,
    height: 34,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
