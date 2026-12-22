export interface ProgramDay {
  day: number;
  title: string;
  techniqueSlug: string;
  minutes: number;
}

export interface BreathingProgram {
  id: string;
  title: string;
  subtitle: string;
  durationDays: number;
  category: 'beginner' | 'stress' | 'sleep';
  days: readonly ProgramDay[];
}

export const BREATHING_PROGRAMS: readonly BreathingProgram[] = [
  {
    id: 'calm-foundations-3d',
    title: '3-Day Calm Foundations',
    subtitle: 'Build a gentle daily breathing habit in 3 minutes a day.',
    durationDays: 3,
    category: 'beginner',
    days: [
      {
        day: 1,
        title: 'Find your natural pace',
        techniqueSlug: 'gentle-paced-breathing',
        minutes: 3,
      },
      {
        day: 2,
        title: 'Lengthen the exhale',
        techniqueSlug: 'extended-exhale',
        minutes: 3,
      },
      {
        day: 3,
        title: 'Balanced steady rhythm',
        techniqueSlug: 'sama-vritti',
        minutes: 3,
      },
    ],
  },
  {
    id: 'workday-reset-5d',
    title: '5-Day Workday Stress Reset',
    subtitle: 'Short midday resets to clear tension and restore focus.',
    durationDays: 5,
    category: 'stress',
    days: [
      {
        day: 1,
        title: 'Fast tension release',
        techniqueSlug: 'physiological-sigh',
        minutes: 2,
      },
      {
        day: 2,
        title: 'Between-meeting clarity',
        techniqueSlug: 'post-meeting-reset',
        minutes: 2,
      },
      {
        day: 3,
        title: 'Steady square focus',
        techniqueSlug: 'box-breathing',
        minutes: 3,
      },
      {
        day: 4,
        title: 'Heart-breath coherence',
        techniqueSlug: 'coherent-breathing',
        minutes: 3,
      },
      {
        day: 5,
        title: 'Afternoon calm anchor',
        techniqueSlug: 'extended-exhale',
        minutes: 3,
      },
    ],
  },
  {
    id: 'sleep-wind-down-7d',
    title: '7-Day Sleep Wind-Down',
    subtitle: 'Evening sessions that gently quiet a busy mind before bed.',
    durationDays: 7,
    category: 'sleep',
    days: [
      {
        day: 1,
        title: 'Arrive in the evening',
        techniqueSlug: 'gentle-paced-breathing',
        minutes: 3,
      },
      {
        day: 2,
        title: 'Drop the shoulders',
        techniqueSlug: 'extended-exhale',
        minutes: 3,
      },
      {
        day: 3,
        title: 'Slow 4-7-8 settle',
        techniqueSlug: 'four-seven-eight',
        minutes: 3,
      },
      {
        day: 4,
        title: 'Drift into stillness',
        techniqueSlug: 'sleep-drift',
        minutes: 3,
      },
      {
        day: 5,
        title: 'Deep coherent rest',
        techniqueSlug: 'coherent-breathing',
        minutes: 5,
      },
      {
        day: 6,
        title: 'Release the week',
        techniqueSlug: 'four-seven-eight',
        minutes: 5,
      },
      {
        day: 7,
        title: 'Quiet night ritual',
        techniqueSlug: 'sleep-drift',
        minutes: 5,
      },
    ],
  },
];

export function getProgramById(id: string): BreathingProgram | undefined {
  return BREATHING_PROGRAMS.find((program) => program.id === id);
}

export function getNextProgramDay(
  program: BreathingProgram,
  completedDays: readonly number[]
): ProgramDay | null {
  const doneSet = new Set(completedDays);
  return program.days.find((d) => !doneSet.has(d.day)) ?? null;
}
