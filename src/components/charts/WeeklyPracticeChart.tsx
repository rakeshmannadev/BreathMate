import { StyleSheet, Text, View } from 'react-native';

import { CalmCard } from '@/components/common/CalmCard';
import type { WeeklyDaySummary } from '@/domain/progress/streaks';
import { useAppTheme } from '@/hooks/use-app-theme';
import { AppRadii, AppSpacing, AppTypography } from '@/theme/tokens';

export interface WeeklyPracticeChartProps {
  days: readonly WeeklyDaySummary[];
}

export function WeeklyPracticeChart({ days }: WeeklyPracticeChartProps) {
  const theme = useAppTheme();
  const maxSeconds = Math.max(
    60,
    ...days.map((d) => d.completedSeconds)
  );

  return (
    <CalmCard>
      <Text style={[styles.title, { color: theme.text }]}>
        Last 7 days
      </Text>
      <View style={styles.barsRow}>
        {days.map((day) => {
          const minutes = Math.round(day.completedSeconds / 60);
          const heightRatio =
            day.completedSeconds === 0
              ? 0.06
              : Math.max(0.14, day.completedSeconds / maxSeconds);

          return (
            <View
              key={day.dayKey}
              accessible
              accessibilityLabel={`${day.weekdayLabel} ${day.dayKey}: ${minutes} minutes`}
              style={styles.barCol}
            >
              <Text style={[styles.valueLabel, { color: theme.textMuted }]}>
                {minutes > 0 ? `${minutes}m` : ''}
              </Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${Math.round(heightRatio * 100)}%`,
                      backgroundColor:
                        day.completedSeconds > 0
                          ? theme.accent
                          : theme.surfaceMuted,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>
                {day.weekdayLabel}
              </Text>
            </View>
          );
        })}
      </View>
    </CalmCard>
  );
}

const styles = StyleSheet.create({
  title: {
    ...AppTypography.subtitle,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: AppSpacing.xs,
    paddingTop: AppSpacing.sm,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: AppSpacing.xs,
  },
  valueLabel: {
    ...AppTypography.caption,
    fontSize: 11,
    minHeight: 16,
  },
  barTrack: {
    width: '68%',
    maxWidth: 28,
    height: 88,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: AppRadii.sm,
    minHeight: 4,
  },
  dayLabel: {
    ...AppTypography.caption,
    fontSize: 12,
  },
});
