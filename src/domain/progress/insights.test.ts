import {
  buildHeatmapDays,
  calculateMoodInsights,
  calculateProgressSummary,
  isMoodShiftPositive,
} from '@/domain/progress/streaks';
import type { BreathingSessionRecord } from '@/storage/models';

function makeSession(
  id: string,
  dayKey: string,
  overrides: Partial<BreathingSessionRecord> = {}
): BreathingSessionRecord {
  return {
    id,
    techniqueId: 'technique-four-seven-eight-v1',
    techniqueSlug: 'four-seven-eight',
    techniqueVersion: 1,
    techniqueNameSnapshot: '4-7-8 Breathing',
    status: 'completed',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 180,
    completedCycles: 9,
    startedAt: `${dayKey}T20:00:00.000Z`,
    endedAt: `${dayKey}T20:03:00.000Z`,
    timezoneAtStart: 'UTC',
    localDayKey: dayKey,
    ...overrides,
  };
}

describe('Phase 1 retention domain helpers', () => {
  it('identifies positive mood shifts', () => {
    expect(isMoodShiftPositive('Stressed', 'Calm')).toBe(true);
    expect(isMoodShiftPositive('Anxious', 'Focused')).toBe(true);
    expect(isMoodShiftPositive('Calm', 'Stressed')).toBe(false);
    expect(isMoodShiftPositive('Calm', 'Calm')).toBe(false);
  });

  it('protects streak with a rest day token after 7 completed days', () => {
    // 7 consecutive days ending 2 days ago (missed yesterday and today not yet done)
    const days = [
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ];
    const sessions = days.map((d, i) => makeSession(`s-${i}`, d));
    const summary = calculateProgressSummary(sessions, '2026-12-16');

    expect(summary.restDayUsed).toBe(true);
    expect(summary.currentStreak).toBe(7);
    expect(summary.restDayTokens).toBe(0);
  });

  it('builds a 30-day heatmap with expected intensity levels', () => {
    const sessions = [
      makeSession('s1', '2026-12-16', { actualDurationSeconds: 120 }),
      makeSession('s2', '2026-12-15', { actualDurationSeconds: 240 }),
      makeSession('s3', '2026-12-14', { actualDurationSeconds: 480 }),
    ];
    const heatmap = buildHeatmapDays(sessions, '2026-12-16', 30);

    expect(heatmap).toHaveLength(30);
    expect(heatmap[29].level).toBe(1);
    expect(heatmap[28].level).toBe(2);
    expect(heatmap[27].level).toBe(3);
    expect(heatmap[0].level).toBe(0);
  });

  it('calculates mood insights and top calming technique', () => {
    const sessions = [
      makeSession('s1', '2026-12-16', {
        moodBefore: 'Stressed',
        moodAfter: 'Calm',
      }),
      makeSession('s2', '2026-12-15', {
        moodBefore: 'Anxious',
        moodAfter: 'Calm',
      }),
      makeSession('s3', '2026-12-14', {
        techniqueSlug: 'box-breathing',
        techniqueNameSnapshot: 'Box Breathing',
        moodBefore: 'Calm',
        moodAfter: 'Calm',
      }),
    ];
    const insights = calculateMoodInsights(sessions);

    expect(insights.totalCheckIns).toBe(3);
    expect(insights.improvedCount).toBe(2);
    expect(insights.improvedPercent).toBe(67);
    expect(insights.topTechnique?.techniqueSlug).toBe('four-seven-eight');
    expect(insights.topTechnique?.improvedPercent).toBe(100);
  });
});
