import {
  calculateProgressSummary,
  calculateStreaks,
} from '@/domain/progress/streaks';
import type { BreathingSessionRecord } from '@/storage/models';

function makeRecord(
  id: string,
  localDayKey: string,
  status: BreathingSessionRecord['status'] = 'completed',
  actualDurationSeconds = 180
): BreathingSessionRecord {
  return {
    id,
    techniqueId: 'technique-gentle-paced-v1',
    techniqueSlug: 'gentle-paced-breathing',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Gentle Paced Breathing',
    status,
    plannedDurationSeconds: 180,
    actualDurationSeconds,
    completedCycles: 20,
    startedAt: `${localDayKey}T10:00:00.000Z`,
    endedAt: `${localDayKey}T10:03:00.000Z`,
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey,
  };
}

describe('streaks and progress summary', () => {
  it('returns zeroes for empty history', () => {
    const summary = calculateProgressSummary([], '2026-12-15');
    expect(summary.totalCompletedSessions).toBe(0);
    expect(summary.totalCompletedSeconds).toBe(0);
    expect(summary.todayCompletedSeconds).toBe(0);
    expect(summary.currentStreak).toBe(0);
    expect(summary.longestStreak).toBe(0);
    expect(summary.weeklyDays).toHaveLength(7);
    expect(summary.weeklyDays[6].dayKey).toBe('2026-12-15');
  });

  it('excludes ended-early and interrupted sessions from completed totals and streaks', () => {
    const sessions = [
      makeRecord('1', '2026-12-15', 'interrupted', 120),
      makeRecord('2', '2026-12-15', 'ended-early', 60),
      makeRecord('3', '2026-12-14', 'completed', 180),
    ];

    const summary = calculateProgressSummary(sessions, '2026-12-15');
    expect(summary.totalCompletedSessions).toBe(1);
    expect(summary.totalCompletedSeconds).toBe(180);
    expect(summary.todayCompletedSeconds).toBe(0);
    // Yesterday had a completed session, so currentStreak is 1
    expect(summary.currentStreak).toBe(1);
    expect(summary.longestStreak).toBe(1);
  });

  it('counts multiple sessions on one day as a single practice day', () => {
    const sessions = [
      makeRecord('1', '2026-12-14', 'completed', 60),
      makeRecord('2', '2026-12-15', 'completed', 120),
      makeRecord('3', '2026-12-15', 'completed', 180),
    ];

    const summary = calculateProgressSummary(sessions, '2026-12-15');
    expect(summary.totalCompletedSessions).toBe(3);
    expect(summary.totalCompletedSeconds).toBe(360);
    expect(summary.todayCompletedSeconds).toBe(300);
    expect(summary.currentStreak).toBe(2);
    expect(summary.longestStreak).toBe(2);
  });

  it('resets current streak after a missed day while preserving longest streak', () => {
    const streaks = calculateStreaks(
      ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-13'],
      '2026-12-15'
    );
    expect(streaks.currentStreak).toBe(0);
    expect(streaks.longestStreak).toBe(4);
  });

  it('handles month/year boundaries cleanly in calendar day math', () => {
    const streaks = calculateStreaks(
      ['2026-12-30', '2026-12-31', '2027-01-01'],
      '2027-01-01'
    );
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(3);
  });
});
