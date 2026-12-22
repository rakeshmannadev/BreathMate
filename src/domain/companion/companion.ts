import type { BreathingSessionRecord, MoodFeel } from '@/storage/models';

export interface SanctuaryItem {
  id: string;
  label: string;
  requiredSparks: number;
  description: string;
}

export const SANCTUARY_ITEMS: readonly SanctuaryItem[] = [
  {
    id: 'warm-cushion',
    label: 'Warm Cushion',
    requiredSparks: 0,
    description: 'Mochi’s cozy starting spot.',
  },
  {
    id: 'sunbeam',
    label: 'Morning Sunbeam',
    requiredSparks: 10,
    description: 'A soft glow for your first sessions.',
  },
  {
    id: 'potted-fern',
    label: 'Potted Fern',
    requiredSparks: 25,
    description: 'Fresh green leaves beside Mochi.',
  },
  {
    id: 'paper-lantern',
    label: 'Paper Lantern',
    requiredSparks: 50,
    description: 'Warm amber light for evening unwinds.',
  },
  {
    id: 'starry-window',
    label: 'Starry Window',
    requiredSparks: 100,
    description: 'A quiet night sky for deep rest.',
  },
];

export const SPARKS_PER_COMPLETED_SESSION = 5;
export const SPARKS_PER_MOOD_CHECKIN = 2;

export function calculateSparksFromSessions(
  sessions: readonly BreathingSessionRecord[]
): number {
  let sparks = 0;
  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    sparks += SPARKS_PER_COMPLETED_SESSION;
    if (session.moodAfter) {
      sparks += SPARKS_PER_MOOD_CHECKIN;
    }
  }
  return sparks;
}

export function getUnlockedSanctuaryItems(sparks: number): SanctuaryItem[] {
  return SANCTUARY_ITEMS.filter((item) => sparks >= item.requiredSparks);
}

export function getNextSanctuaryItem(sparks: number): SanctuaryItem | null {
  return SANCTUARY_ITEMS.find((item) => sparks < item.requiredSparks) ?? null;
}

export function getMochiDailyWhisper(options: {
  mood: MoodFeel;
  currentHour: number;
  currentStreak: number;
  todayCompletedSeconds: number;
  lastSession?: BreathingSessionRecord;
}): string {
  const { mood, currentHour, currentStreak, todayCompletedSeconds, lastSession } =
    options;

  if (todayCompletedSeconds > 0 && currentStreak >= 3) {
    return `Day ${currentStreak} complete — Mochi saved your calm spot for tomorrow.`;
  }

  if (
    lastSession?.moodBefore &&
    lastSession?.moodAfter &&
    lastSession.moodAfter === 'Calm' &&
    lastSession.moodBefore !== 'Calm'
  ) {
    return `Last time you felt ${lastSession.moodBefore}, ${lastSession.techniqueNameSnapshot} brought you to Calm.`;
  }

  if (currentHour >= 22 || currentHour < 5) {
    if (mood === 'Tired') {
      return 'Soft lights, slower exhales. Ready when you are.';
    }
  }

  const moodWhispers: Record<MoodFeel, string> = {
    Calm: 'Nice and steady. Keep that ease with Gentle Paced Breathing.',
    Stressed: "Long day? Let's slow your pulse with 4-7-8 or a quick sigh.",
    Tired: 'Sleepy paws! Try Gentle Paced Breathing for a soft lift.',
    Focused: 'Sharp mind! Box Breathing keeps your clarity locked in.',
    Anxious: 'Safe here. Try Extended Exhale at your own pace.',
  };
  return moodWhispers[mood];
}
