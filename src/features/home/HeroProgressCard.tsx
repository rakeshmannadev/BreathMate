import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';

import { CalmCard } from '@/components/common/CalmCard';
import type { ProgressSummary } from '@/domain/progress/streaks';
import { formatPracticeDuration } from '@/features/progress/ProgressView';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

import { formatRelativeDayLabel } from './homeHelpers';
import { CheckCircleIcon, FlameIcon } from './HomeIcons';

export interface HeroProgressCardProps {
  summary: ProgressSummary;
  dailyGoalMinutes: number;
  todayKey: string;
  onPressProgress?: () => void;
}

const CHART_HEIGHT = 108;
const BAR_TOP_PAD = 10;
const BAR_BOTTOM_Y = 98;
const BAR_AREA_HEIGHT = BAR_BOTTOM_Y - BAR_TOP_PAD;

export function HeroProgressCard({
  summary,
  dailyGoalMinutes,
  todayKey,
  onPressProgress,
}: HeroProgressCardProps) {
  const theme = useAppTheme();
  const [chartWidth, setChartWidth] = useState(280);
  const [selectedIndex, setSelectedIndex] = useState(
    Math.max(0, summary.weeklyDays.length - 1)
  );

  const days = summary.weeklyDays;
  const safeIndex = Math.min(selectedIndex, Math.max(0, days.length - 1));
  const selectedDay = days[safeIndex];

  const goalSeconds = dailyGoalMinutes > 0 ? dailyGoalMinutes * 60 : 0;
  const maxSeconds = Math.max(
    60,
    goalSeconds,
    ...days.map((d) => d.completedSeconds)
  );

  const weeklyTotalSeconds = days.reduce(
    (sum, d) => sum + d.completedSeconds,
    0
  );
  const todayGoalProgress =
    goalSeconds > 0
      ? Math.min(1, summary.todayCompletedSeconds / goalSeconds)
      : 0;
  const goalMetToday =
    goalSeconds > 0 && summary.todayCompletedSeconds >= goalSeconds;

  const slotWidth = days.length > 0 ? chartWidth / days.length : chartWidth;
  const barWidth = Math.min(24, Math.max(14, slotWidth * 0.48));
  const goalLineY =
    goalSeconds > 0
      ? BAR_BOTTOM_Y - (goalSeconds / maxSeconds) * BAR_AREA_HEIGHT
      : null;

  return (
    <CalmCard elevated style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headlineBlock}>
          <Text style={[styles.heroValue, { color: theme.text }]}>
            {summary.todayCompletedSeconds === 0
              ? '0 min'
              : formatPracticeDuration(summary.todayCompletedSeconds)}
          </Text>
          <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
            {dailyGoalMinutes > 0
              ? `of ${dailyGoalMinutes} min daily goal`
              : 'practiced today'}
          </Text>
        </View>

        <View style={styles.badgesColumn}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              summary.currentStreak > 0
                ? `${summary.currentStreak} day streak. Open progress`
                : 'No active streak. Open progress'
            }
            disabled={!onPressProgress}
            onPress={onPressProgress}
            style={({ pressed }) => [
              styles.streakPill,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <FlameIcon
              size={15}
              color={
                summary.currentStreak > 0 ? theme.accent : theme.textMuted
              }
            />
            <Text
              style={[
                styles.streakText,
                {
                  color:
                    summary.currentStreak > 0
                      ? theme.text
                      : theme.textSecondary,
                },
              ]}
            >
              {summary.currentStreak > 0
                ? `${summary.currentStreak}d streak`
                : 'Start streak'}
            </Text>
          </Pressable>

          {goalMetToday ? (
            <View
              style={[
                styles.goalMetPill,
                { backgroundColor: theme.accentSoft },
              ]}
            >
              <CheckCircleIcon size={14} color={theme.accent} />
              <Text style={[styles.goalMetText, { color: theme.accent }]}>
                Goal met
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={styles.chartWrapper}
        onLayout={(e) => {
          const nextWidth = Math.round(e.nativeEvent.layout.width);
          if (nextWidth > 0 && nextWidth !== chartWidth) {
            setChartWidth(nextWidth);
          }
        }}
      >
        <Svg
          width={chartWidth}
          height={CHART_HEIGHT}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Defs>
            <LinearGradient id="heroBarActive" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.accent} stopOpacity="1" />
              <Stop offset="1" stopColor={theme.accent} stopOpacity="0.68" />
            </LinearGradient>
          </Defs>

          {goalLineY !== null ? (
            <Line
              x1={0}
              y1={goalLineY}
              x2={chartWidth}
              y2={goalLineY}
              stroke={theme.textMuted}
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.55}
            />
          ) : null}

          <Line
            x1={0}
            y1={BAR_BOTTOM_Y}
            x2={chartWidth}
            y2={BAR_BOTTOM_Y}
            stroke={theme.border}
            strokeWidth={1}
          />

          {days.map((day, index) => {
            const x = index * slotWidth + (slotWidth - barWidth) / 2;
            const isSelected = index === safeIndex;

            if (day.completedSeconds === 0) {
              const emptyHeight = 5;
              return (
                <Rect
                  key={day.dayKey}
                  x={x}
                  y={BAR_BOTTOM_Y - emptyHeight}
                  width={barWidth}
                  height={emptyHeight}
                  rx={2.5}
                  fill={isSelected ? theme.textMuted : theme.surfaceMuted}
                  opacity={isSelected ? 0.9 : 1}
                />
              );
            }

            const barHeight = Math.max(
              10,
              (day.completedSeconds / maxSeconds) * BAR_AREA_HEIGHT
            );
            const y = BAR_BOTTOM_Y - barHeight;

            return (
              <Rect
                key={day.dayKey}
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={barWidth / 2}
                fill={isSelected ? 'url(#heroBarActive)' : theme.textSecondary}
                opacity={isSelected ? 1 : 0.4}
              />
            );
          })}
        </Svg>

        <View style={styles.dayColumnsOverlay}>
          {days.map((day, index) => {
            const isSelected = index === safeIndex;
            const isToday = day.dayKey === todayKey;
            const minutes = Math.round(day.completedSeconds / 60);

            return (
              <Pressable
                key={day.dayKey}
                accessibilityRole="button"
                accessibilityLabel={`${day.weekdayLabel}, ${formatRelativeDayLabel(day.dayKey, todayKey)}: ${minutes} minutes, ${day.completedSessions} sessions`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedIndex(index)}
                style={styles.dayColumnHit}
              >
                <Text
                  style={[
                    styles.dayLabel,
                    {
                      color: isSelected ? theme.text : theme.textMuted,
                      fontWeight: isSelected || isToday ? '600' : '400',
                    },
                  ]}
                >
                  {isToday ? 'Today' : day.weekdayLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.readoutRow,
          { borderTopColor: theme.border },
        ]}
      >
        <Text style={[styles.readoutPrimary, { color: theme.text }]}>
          {selectedDay
            ? `${formatRelativeDayLabel(selectedDay.dayKey, todayKey)} · ${
                selectedDay.completedSeconds > 0
                  ? formatPracticeDuration(selectedDay.completedSeconds)
                  : 'No sessions'
              }`
            : 'Last 7 days'}
          {selectedDay && selectedDay.completedSessions > 0
            ? ` (${selectedDay.completedSessions} ${
                selectedDay.completedSessions === 1 ? 'session' : 'sessions'
              })`
            : ''}
        </Text>
        <Text style={[styles.readoutSecondary, { color: theme.textSecondary }]}>
          7d: {weeklyTotalSeconds > 0 ? formatPracticeDuration(weeklyTotalSeconds) : '0 min'}
        </Text>
      </View>

      {dailyGoalMinutes > 0 ? (
        <View
          accessible
          accessibilityLabel={`Daily goal progress: ${Math.round(todayGoalProgress * 100)} percent`}
          style={[
            styles.goalTrack,
            { backgroundColor: theme.surfaceMuted },
          ]}
        >
          <View
            style={[
              styles.goalFill,
              {
                width: `${Math.round(todayGoalProgress * 100)}%`,
                backgroundColor: theme.accent,
              },
            ]}
          />
        </View>
      ) : null}
    </CalmCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: AppSpacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: AppSpacing.md,
  },
  headlineBlock: {
    flex: 1,
    gap: 2,
  },
  heroValue: {
    ...AppTypography.hero,
    fontVariant: ['tabular-nums'],
  },
  heroSubtitle: {
    ...AppTypography.caption,
  },
  badgesColumn: {
    alignItems: 'flex-end',
    gap: AppSpacing.xs,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: 6,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  streakText: {
    ...AppTypography.label,
    fontVariant: ['tabular-nums'],
  },
  goalMetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 4,
    borderRadius: AppRadii.pill,
  },
  goalMetText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  chartWrapper: {
    position: 'relative',
    height: CHART_HEIGHT + 28,
    width: '100%',
  },
  dayColumnsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  dayColumnHit: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 2,
  },
  dayLabel: {
    ...AppTypography.caption,
    fontSize: 12,
  },
  readoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: AppSpacing.sm,
    paddingTop: AppSpacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  readoutPrimary: {
    ...AppTypography.caption,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    flex: 1,
  },
  readoutSecondary: {
    ...AppTypography.caption,
    fontVariant: ['tabular-nums'],
  },
  goalTrack: {
    height: 4,
    width: '100%',
    borderRadius: AppRadii.pill,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    borderRadius: AppRadii.pill,
  },
});
