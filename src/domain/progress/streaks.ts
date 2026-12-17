import type { BreathingSessionRecord } from '@/storage/models';

export interface WeeklyDaySummary {
  dayKey: string; // YYYY-MM-DD
  weekdayLabel: string;
  completedSeconds: number;
  completedSessions: number;
}

export interface ProgressSummary {
  totalCompletedSessions: number;
  totalCompletedSeconds: number;
  todayCompletedSeconds: number;
  currentStreak: number;
  longestStreak: number;
  weeklyDays: WeeklyDaySummary[];
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function parseDayKeyToUtcMs(dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function formatUtcMsToDayKey(utcMs: number): string {
  const date = new Date(utcMs);
  const y = String(date.getUTCFullYear());
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDayKey(dayKey: string, deltaDays: number): string {
  const DAY_MS = 24 * 60 * 60 * 1000;
  return formatUtcMsToDayKey(parseDayKeyToUtcMs(dayKey) + deltaDays * DAY_MS);
}

export function getWeekdayLabel(dayKey: string): string {
  const dayIndex = new Date(parseDayKeyToUtcMs(dayKey)).getUTCDay();
  return WEEKDAY_SHORT[dayIndex] ?? '';
}

export function calculateStreaks(
  completedDayKeys: Iterable<string>,
  todayKey: string
): { currentStreak: number; longestStreak: number } {
  const uniqueDays = Array.from(new Set(completedDayKeys)).sort();
  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const expectedNext = addDaysToDayKey(uniqueDays[i - 1], 1);
    if (uniqueDays[i] === expectedNext) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 1;
    }
  }

  const daySet = new Set(uniqueDays);
  const yesterdayKey = addDaysToDayKey(todayKey, -1);

  let anchor: string | null = null;
  if (daySet.has(todayKey)) {
    anchor = todayKey;
  } else if (daySet.has(yesterdayKey)) {
    anchor = yesterdayKey;
  }

  if (!anchor) {
    return { currentStreak: 0, longestStreak };
  }

  let currentStreak = 0;
  let cursor = anchor;
  while (daySet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDayKey(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

export function calculateProgressSummary(
  sessions: readonly BreathingSessionRecord[],
  todayKey: string
): ProgressSummary {
  const completed = sessions.filter((s) => s.status === 'completed');

  let totalCompletedSeconds = 0;
  let todayCompletedSeconds = 0;
  const byDay = new Map<string, { seconds: number; count: number }>();

  for (const session of completed) {
    totalCompletedSeconds += session.actualDurationSeconds;
    if (session.localDayKey === todayKey) {
      todayCompletedSeconds += session.actualDurationSeconds;
    }
    const existing = byDay.get(session.localDayKey);
    if (existing) {
      existing.seconds += session.actualDurationSeconds;
      existing.count += 1;
    } else {
      byDay.set(session.localDayKey, {
        seconds: session.actualDurationSeconds,
        count: 1,
      });
    }
  }

  const { currentStreak, longestStreak } = calculateStreaks(
    byDay.keys(),
    todayKey
  );

  const weeklyDays: WeeklyDaySummary[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dayKey = addDaysToDayKey(todayKey, offset);
    const entry = byDay.get(dayKey);
    weeklyDays.push({
      dayKey,
      weekdayLabel: getWeekdayLabel(dayKey),
      completedSeconds: entry?.seconds ?? 0,
      completedSessions: entry?.count ?? 0,
    });
  }

  return {
    totalCompletedSessions: completed.length,
    totalCompletedSeconds,
    todayCompletedSeconds,
    currentStreak,
    longestStreak,
    weeklyDays,
  };
}
