import type { BreathingTechnique } from '@/domain/breathing/types';
import {
  addDaysToDayKey,
  parseDayKeyToUtcMs,
} from '@/domain/progress/streaks';
import type { BreathingSessionRecord, MoodFeel } from '@/storage/models';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getTimeOfDayGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Take a calm breath';
}

export function getDailyRitualLabel(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Morning grounding';
  if (hour >= 12 && hour < 17) return 'Midday reset';
  if (hour >= 17 && hour < 22) return 'Evening unwind';
  return 'Late-night calm';
}

export function formatRelativeDayLabel(
  dayKey: string,
  todayKey: string
): string {
  if (dayKey === todayKey) return 'Today';
  if (dayKey === addDaysToDayKey(todayKey, -1)) return 'Yesterday';

  const date = new Date(parseDayKeyToUtcMs(dayKey));
  const month = MONTH_SHORT[date.getUTCMonth()] ?? '';
  const day = date.getUTCDate();
  return `${month} ${day}`;
}

export function formatRhythmSummary(technique: BreathingTechnique): string {
  return technique.cycle.phases
    .map((phase) => {
      if (phase.type === 'inhale') return `${phase.durationSeconds}s in`;
      if (phase.type === 'exhale') return `${phase.durationSeconds}s out`;
      return `${phase.durationSeconds}s hold`;
    })
    .join(' · ');
}

export interface RecommendedPracticePick {
  technique: BreathingTechnique;
  reason: string;
}

const MOOD_TECHNIQUE_SLUGS: Record<
  MoodFeel,
  { slug: string; reason: string }
> = {
  Calm: {
    slug: 'gentle-paced-breathing',
    reason: 'Recommended for Calm',
  },
  Stressed: {
    slug: 'four-seven-eight',
    reason: 'Recommended for Stressed',
  },
  Tired: {
    slug: 'gentle-paced-breathing',
    reason: 'Recommended for Tired',
  },
  Focused: {
    slug: 'box-breathing',
    reason: 'Recommended for Focused',
  },
  Anxious: {
    slug: 'extended-exhale',
    reason: 'Recommended for Anxious',
  },
};

export function pickTechniqueForMood(
  techniques: readonly BreathingTechnique[],
  mood: MoodFeel
): RecommendedPracticePick | null {
  if (techniques.length === 0) return null;
  const mapping = MOOD_TECHNIQUE_SLUGS[mood];
  const matched = techniques.find((t) => t.slug === mapping.slug);
  if (matched) {
    return { technique: matched, reason: mapping.reason };
  }
  const fallback = techniques.find((t) => t.isFeatured) ?? techniques[0];
  return { technique: fallback, reason: mapping.reason };
}

export function pickRecommendedTechnique(
  techniques: readonly BreathingTechnique[],
  sessions: readonly BreathingSessionRecord[],
  hour: number
): RecommendedPracticePick | null {
  if (techniques.length === 0) return null;

  if (sessions.length === 0) {
    const beginner =
      techniques.find((t) => t.category === 'beginner') ?? techniques[0];
    return { technique: beginner, reason: 'Great place to start' };
  }

  if (hour >= 20 || hour < 5) {
    const windDown = techniques.find((t) => t.category === 'wind-down');
    if (windDown) {
      return { technique: windDown, reason: 'Evening wind-down' };
    }
  }

  if (hour >= 12 && hour < 17) {
    const focus = techniques.find((t) => t.category === 'focus');
    if (focus) {
      return { technique: focus, reason: 'Midday focus' };
    }
  }

  if (hour >= 5 && hour < 12) {
    const gentle = techniques.find((t) => t.category === 'beginner');
    if (gentle) {
      return { technique: gentle, reason: 'Morning steady rhythm' };
    }
  }

  const featured = techniques.find((t) => t.isFeatured) ?? techniques[0];
  return { technique: featured, reason: 'Recommended for you' };
}
