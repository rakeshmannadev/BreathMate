import { z } from 'zod';

export const themePreferenceSchema = z.enum(['system', 'light', 'dark']);
export type ThemePreference = z.infer<typeof themePreferenceSchema>;

export const ambientSoundscapeSchema = z.enum([
  'none',
  'rain',
  'ocean',
  'forest',
  'drone',
]);
export type AmbientSoundscapeId = z.infer<typeof ambientSoundscapeSchema>;

export const audioMixModeSchema = z.enum([
  'balanced',
  'ambient-only',
  'cues-only',
]);
export type AudioMixMode = z.infer<typeof audioMixModeSchema>;

export const appPreferencesSchema = z.object({
  soundEnabled: z.boolean(),
  voiceGuidanceEnabled: z.boolean(),
  hapticsEnabled: z.boolean(),
  defaultDurationMinutes: z.number().int().positive().max(60),
  dailyGoalMinutes: z.number().int().nonnegative().max(120),
  theme: themePreferenceSchema,
  ambientSoundscape: ambientSoundscapeSchema.optional(),
  audioMixMode: audioMixModeSchema.optional(),
  updatedAt: z.string().min(1),
});
export type AppPreferences = z.infer<typeof appPreferencesSchema>;

export const reminderSettingsSchema = z.object({
  enabled: z.boolean(),
  localTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'localTime must be HH:mm'),
  weekdays: z.array(z.number().int().min(0).max(6)),
  morningEnabled: z.boolean().optional(),
  morningTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'morningTime must be HH:mm')
    .optional(),
  skipIfPracticedToday: z.boolean().optional(),
  notificationId: z.string().min(1).optional(),
  updatedAt: z.string().min(1),
});
export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;

export const sessionStatusSchema = z.enum([
  'completed',
  'ended-early',
  'interrupted',
]);
export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export const breathingSessionRecordSchema = z.object({
  id: z.string().min(1),
  techniqueId: z.string().min(1),
  techniqueSlug: z.string().min(1),
  techniqueVersion: z.number().int().positive(),
  techniqueNameSnapshot: z.string().min(1),
  status: sessionStatusSchema,
  plannedDurationSeconds: z.number().int().positive(),
  actualDurationSeconds: z.number().nonnegative(),
  completedCycles: z.number().int().nonnegative(),
  startedAt: z.string().min(1),
  endedAt: z.string().min(1),
  timezoneAtStart: z.string().min(1),
  localDayKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'localDayKey must be YYYY-MM-DD'),
  moodBefore: z.enum(['Calm', 'Stressed', 'Tired', 'Focused', 'Anxious']).optional(),
  moodAfter: z.enum(['Calm', 'Stressed', 'Tired', 'Focused', 'Anxious']).optional(),
  programId: z.string().min(1).optional(),
  programDay: z.number().int().positive().optional(),
});
export type BreathingSessionRecord = z.infer<
  typeof breathingSessionRecordSchema
>;

export const sessionHistorySchema = z.array(breathingSessionRecordSchema);

export const favoritesSchema = z.array(z.string().min(1));

export const moodFeelSchema = z.enum([
  'Calm',
  'Stressed',
  'Tired',
  'Focused',
  'Anxious',
]);
export type MoodFeel = z.infer<typeof moodFeelSchema>;

export const onboardingStateSchema = z.object({
  completed: z.boolean(),
  completedAt: z.string().min(1).optional(),
  safetyNoticeVersion: z.string().min(1).optional(),
  userName: z.string().min(1).optional(),
  userAge: z.number().int().min(1).max(150).optional(),
  initialMood: moodFeelSchema.optional(),
});
export type OnboardingState = z.infer<typeof onboardingStateSchema>;

export const activeSessionCheckpointSchema = z.object({
  sessionId: z.string().min(1),
  techniqueId: z.string().min(1),
  techniqueSlug: z.string().min(1),
  techniqueVersion: z.number().int().positive(),
  techniqueNameSnapshot: z.string().min(1),
  plannedDurationSeconds: z.number().int().positive(),
  startedAt: z.string().min(1),
  timezoneAtStart: z.string().min(1),
  localDayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  moodBefore: z.enum(['Calm', 'Stressed', 'Tired', 'Focused', 'Anxious']).optional(),
  programId: z.string().min(1).optional(),
  programDay: z.number().int().positive().optional(),
});
export type ActiveSessionCheckpoint = z.infer<
  typeof activeSessionCheckpointSchema
>;

export const programProgressMapSchema = z.record(
  z.string(),
  z.array(z.number().int().positive())
);
export type ProgramProgressMap = z.infer<typeof programProgressMapSchema>;

export const storageMetaSchema = z.object({
  schemaVersion: z.number().int().positive(),
  lastMigrationAt: z.string().min(1),
});
export type StorageMeta = z.infer<typeof storageMetaSchema>;
