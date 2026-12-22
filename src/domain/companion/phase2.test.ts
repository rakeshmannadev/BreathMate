import {
  calculateSparksFromSessions,
  getNextSanctuaryItem,
  getUnlockedSanctuaryItems,
} from '@/domain/companion/companion';
import {
  BREATHING_PROGRAMS,
  getNextProgramDay,
} from '@/domain/programs/programs';
import {
  evaluateMilestones,
  evaluateWeeklyQuests,
} from '@/domain/progress/milestones';
import type { BreathingSessionRecord } from '@/storage/models';

function makeSession(
  id: string,
  dayKey: string,
  overrides: Partial<BreathingSessionRecord> = {}
): BreathingSessionRecord {
  return {
    id,
    techniqueId: 'technique-gentle-paced-v1',
    techniqueSlug: 'gentle-paced-breathing',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Gentle Paced Breathing',
    status: 'completed',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 180,
    completedCycles: 22,
    startedAt: `${dayKey}T08:00:00.000Z`,
    endedAt: `${dayKey}T08:03:00.000Z`,
    timezoneAtStart: 'UTC',
    localDayKey: dayKey,
    ...overrides,
  };
}

describe('Phase 2 domain modules', () => {
  it('calculates Calm Sparks and sanctuary unlocks from completed sessions', () => {
    const sessions = [
      makeSession('s1', '2026-12-15', { moodAfter: 'Calm' }),
      makeSession('s2', '2026-12-16'),
    ];
    const sparks = calculateSparksFromSessions(sessions);
    expect(sparks).toBe(12); // 5+2 + 5
    const unlocked = getUnlockedSanctuaryItems(sparks);
    expect(unlocked.map((i) => i.id)).toEqual(['warm-cushion', 'sunbeam']);
    expect(getNextSanctuaryItem(sparks)?.id).toBe('potted-fern');
  });

  it('tracks multi-day program next step cleanly', () => {
    const foundations = BREATHING_PROGRAMS[0];
    expect(getNextProgramDay(foundations, [])?.day).toBe(1);
    expect(getNextProgramDay(foundations, [1, 2])?.day).toBe(3);
    expect(getNextProgramDay(foundations, [1, 2, 3])).toBeNull();
  });

  it('evaluates milestones and weekly quests', () => {
    const sessions = [
      makeSession('s1', '2026-12-14', {
        techniqueSlug: 'gentle-paced-breathing',
        moodAfter: 'Calm',
      }),
      makeSession('s2', '2026-12-15', {
        techniqueSlug: 'box-breathing',
        moodAfter: 'Focused',
      }),
      makeSession('s3', '2026-12-16', {
        techniqueSlug: 'four-seven-eight',
        moodAfter: 'Calm',
      }),
    ];
    const milestones = evaluateMilestones(sessions, '2026-12-16');
    expect(milestones.find((m) => m.id === 'first-breath')?.unlocked).toBe(
      true
    );
    expect(milestones.find((m) => m.id === 'streak-3')?.unlocked).toBe(true);
    expect(milestones.find((m) => m.id === 'explorer-4')?.unlocked).toBe(false);

    const quests = evaluateWeeklyQuests(sessions, '2026-12-16');
    expect(quests.find((q) => q.id === 'weekly-variety-2')?.completed).toBe(
      true
    );
    expect(quests.find((q) => q.id === 'weekly-checkins-3')?.completed).toBe(
      true
    );
    expect(quests.find((q) => q.id === 'weekly-days-4')?.current).toBe(3);
  });
});
