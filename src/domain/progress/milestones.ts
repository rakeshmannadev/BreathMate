import { calculateProgressSummary } from '@/domain/progress/streaks';
import type { BreathingSessionRecord } from '@/storage/models';

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface WeeklyQuest {
  id: string;
  title: string;
  current: number;
  target: number;
  completed: boolean;
}

export function evaluateMilestones(
  sessions: readonly BreathingSessionRecord[],
  todayKey: string
): MilestoneBadge[] {
  const completed = sessions.filter((s) => s.status === 'completed');
  const summary = calculateProgressSummary(sessions, todayKey);
  const uniqueTechniques = new Set(completed.map((s) => s.techniqueSlug));
  const totalMinutes = Math.floor(summary.totalCompletedSeconds / 60);

  return [
    {
      id: 'first-breath',
      title: 'First Breath',
      description: 'Complete your first guided session.',
      unlocked: completed.length >= 1,
    },
    {
      id: 'streak-3',
      title: '3-Day Rhythm',
      description: 'Practice 3 days in a row.',
      unlocked: summary.longestStreak >= 3,
    },
    {
      id: 'streak-7',
      title: 'Full Week',
      description: 'Reach a 7-day streak.',
      unlocked: summary.longestStreak >= 7,
    },
    {
      id: 'explorer-4',
      title: 'Calm Explorer',
      description: 'Try 4 different breathing techniques.',
      unlocked: uniqueTechniques.size >= 4,
    },
    {
      id: 'minutes-60',
      title: 'Quiet Hour',
      description: 'Complete 60 total minutes of breathing.',
      unlocked: totalMinutes >= 60,
    },
  ];
}

export function evaluateWeeklyQuests(
  sessions: readonly BreathingSessionRecord[],
  todayKey: string
): WeeklyQuest[] {
  const summary = calculateProgressSummary(sessions, todayKey);
  const weekDayKeys = new Set(summary.weeklyDays.map((d) => d.dayKey));
  const completedThisWeek = sessions.filter(
    (s) => s.status === 'completed' && weekDayKeys.has(s.localDayKey)
  );
  const uniqueTechniquesThisWeek = new Set(
    completedThisWeek.map((s) => s.techniqueSlug)
  );
  const checkInsThisWeek = completedThisWeek.filter(
    (s) => s.moodAfter !== undefined
  );

  return [
    {
      id: 'weekly-days-4',
      title: 'Show up 4 days this week',
      current: Math.min(4, summary.weeklyActiveDays),
      target: 4,
      completed: summary.weeklyActiveDays >= 4,
    },
    {
      id: 'weekly-variety-2',
      title: 'Try 2 different techniques',
      current: Math.min(2, uniqueTechniquesThisWeek.size),
      target: 2,
      completed: uniqueTechniquesThisWeek.size >= 2,
    },
    {
      id: 'weekly-checkins-3',
      title: 'Log 3 mood check-ins',
      current: Math.min(3, checkInsThisWeek.length),
      target: 3,
      completed: checkInsThisWeek.length >= 3,
    },
  ];
}
