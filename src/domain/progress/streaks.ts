import type { BreathingSessionRecord, MoodFeel } from '@/storage/models';

export interface WeeklyDaySummary {
  dayKey: string; // YYYY-MM-DD
  weekdayLabel: string;
  completedSeconds: number;
  completedSessions: number;
}

export interface HeatmapDay {
  dayKey: string;
  completedSeconds: number;
  completedSessions: number;
  level: 0 | 1 | 2 | 3;
}

export interface TechniqueMoodInsight {
  techniqueSlug: string;
  techniqueName: string;
  totalCheckIns: number;
  improvedCount: number;
  improvedPercent: number;
}

export interface MoodInsightsSummary {
  totalCheckIns: number;
  improvedCount: number;
  improvedPercent: number;
  topTechnique: TechniqueMoodInsight | null;
}

export interface ProgressSummary {
  totalCompletedSessions: number;
  totalCompletedSeconds: number;
  todayCompletedSeconds: number;
  currentStreak: number;
  longestStreak: number;
  weeklyActiveDays: number;
  restDayTokens: number;
  restDayUsed: boolean;
  weeklyDays: WeeklyDaySummary[];
}

export const MOOD_CALM_SCORE: Record<MoodFeel, number> = {
  Anxious: 1,
  Stressed: 2,
  Tired: 2,
  Focused: 4,
  Calm: 5,
};

export function isMoodShiftPositive(
  before: MoodFeel,
  after: MoodFeel
): boolean {
  if (before === after) return false;
  return MOOD_CALM_SCORE[after] > MOOD_CALM_SCORE[before];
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
  todayKey: string,
  options: { allowRestDay?: boolean } = {}
): { currentStreak: number; longestStreak: number; restDayUsed: boolean } {
  const uniqueDays = Array.from(new Set(completedDayKeys)).sort();
  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0, restDayUsed: false };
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
  const twoDaysAgoKey = addDaysToDayKey(todayKey, -2);

  let anchor: string | null = null;
  let restDayUsed = false;
  if (daySet.has(todayKey)) {
    anchor = todayKey;
  } else if (daySet.has(yesterdayKey)) {
    anchor = yesterdayKey;
  } else if (options.allowRestDay && daySet.has(twoDaysAgoKey)) {
    anchor = twoDaysAgoKey;
    restDayUsed = true;
  }

  if (!anchor) {
    return { currentStreak: 0, longestStreak, restDayUsed: false };
  }

  let currentStreak = 0;
  let cursor = anchor;
  while (daySet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDayKey(cursor, -1);
  }

  return { currentStreak, longestStreak, restDayUsed };
}

export function buildHeatmapDays(
  sessions: readonly BreathingSessionRecord[],
  todayKey: string,
  numDays = 30
): HeatmapDay[] {
  const byDay = new Map<string, { seconds: number; count: number }>();
  for (const session of sessions) {
    if (session.status !== 'completed') continue;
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

  const result: HeatmapDay[] = [];
  for (let offset = -(numDays - 1); offset <= 0; offset++) {
    const dayKey = addDaysToDayKey(todayKey, offset);
    const entry = byDay.get(dayKey);
    const seconds = entry?.seconds ?? 0;
    const count = entry?.count ?? 0;
    let level: 0 | 1 | 2 | 3 = 0;
    if (seconds > 0 && seconds < 180) level = 1;
    else if (seconds >= 180 && seconds < 420) level = 2;
    else if (seconds >= 420) level = 3;

    result.push({
      dayKey,
      completedSeconds: seconds,
      completedSessions: count,
      level,
    });
  }
  return result;
}

export function calculateMoodInsights(
  sessions: readonly BreathingSessionRecord[]
): MoodInsightsSummary {
  const checkIns = sessions.filter(
    (s) =>
      s.status === 'completed' &&
      s.moodBefore !== undefined &&
      s.moodAfter !== undefined
  );

  if (checkIns.length === 0) {
    return {
      totalCheckIns: 0,
      improvedCount: 0,
      improvedPercent: 0,
      topTechnique: null,
    };
  }

  let improvedCount = 0;
  const byTechnique = new Map<
    string,
    { name: string; total: number; improved: number }
  >();

  for (const session of checkIns) {
    const improved = isMoodShiftPositive(
      session.moodBefore!,
      session.moodAfter!
    );
    if (improved) improvedCount += 1;

    const current = byTechnique.get(session.techniqueSlug);
    if (current) {
      current.total += 1;
      if (improved) current.improved += 1;
    } else {
      byTechnique.set(session.techniqueSlug, {
        name: session.techniqueNameSnapshot,
        total: 1,
        improved: improved ? 1 : 0,
      });
    }
  }

  let topTechnique: TechniqueMoodInsight | null = null;
  for (const [slug, stats] of byTechnique.entries()) {
    const percent = Math.round((stats.improved / stats.total) * 100);
    if (
      !topTechnique ||
      stats.improved > topTechnique.improvedCount ||
      (stats.improved === topTechnique.improvedCount &&
        percent > topTechnique.improvedPercent)
    ) {
      topTechnique = {
        techniqueSlug: slug,
        techniqueName: stats.name,
        totalCheckIns: stats.total,
        improvedCount: stats.improved,
        improvedPercent: percent,
      };
    }
  }

  return {
    totalCheckIns: checkIns.length,
    improvedCount,
    improvedPercent: Math.round((improvedCount / checkIns.length) * 100),
    topTechnique,
  };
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

  const earnedRestTokens = Math.min(2, Math.floor(byDay.size / 7));
  const { currentStreak, longestStreak, restDayUsed } = calculateStreaks(
    byDay.keys(),
    todayKey,
    { allowRestDay: earnedRestTokens > 0 }
  );
  const restDayTokens = Math.max(0, earnedRestTokens - (restDayUsed ? 1 : 0));

  const weeklyDays: WeeklyDaySummary[] = [];
  let weeklyActiveDays = 0;
  for (let offset = -6; offset <= 0; offset++) {
    const dayKey = addDaysToDayKey(todayKey, offset);
    const entry = byDay.get(dayKey);
    if (entry && entry.count > 0) {
      weeklyActiveDays += 1;
    }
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
    weeklyActiveDays,
    restDayTokens,
    restDayUsed,
    weeklyDays,
  };
}
