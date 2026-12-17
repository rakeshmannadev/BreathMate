import { z } from 'zod';

import type { BreathingTechnique } from './types';

export const MAX_PHASE_DURATION_SECONDS = 60;
export const MAX_ESTIMATED_MINUTES = 60;

export const breathingPhaseTypeSchema = z.enum([
  'inhale',
  'hold',
  'exhale',
  'rest',
]);

export const breathingChannelSchema = z.enum([
  'nose',
  'mouth',
  'comfortable',
  'none',
]);

export const visualStateSchema = z.enum([
  'expand',
  'hold',
  'contract',
  'rest',
]);

export const techniqueCategorySchema = z.enum([
  'relaxation',
  'focus',
  'wind-down',
  'beginner',
]);

export const techniqueDifficultySchema = z.enum(['beginner', 'intermediate']);

export const breathingPhaseSchema = z.object({
  id: z.string().min(1, 'Phase id must not be empty'),
  type: breathingPhaseTypeSchema,
  durationSeconds: z
    .number()
    .finite('Phase duration must be finite')
    .positive('Phase duration must be positive')
    .max(
      MAX_PHASE_DURATION_SECONDS,
      `Phase duration must not exceed ${MAX_PHASE_DURATION_SECONDS} seconds`
    ),
  instruction: z.string().min(1, 'Phase instruction must not be empty'),
  shortInstruction: z.string().min(1).optional(),
  channel: breathingChannelSchema,
  visualState: visualStateSchema,
  isSkippable: z.boolean().optional(),
});

export const breathingTechniqueSchema = z
  .object({
    id: z.string().min(1, 'Technique id must not be empty'),
    slug: z
      .string()
      .min(1, 'Technique slug must not be empty')
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Technique slug must be lowercase kebab-case'
      ),
    version: z.number().int('Version must be an integer').positive(),
    name: z.string().min(1, 'Technique name must not be empty'),
    shortDescription: z.string().min(1, 'Short description must not be empty'),
    description: z.string().min(1, 'Description must not be empty'),
    category: techniqueCategorySchema,
    tags: z.array(z.string().min(1)),
    difficulty: techniqueDifficultySchema,
    estimatedMinutes: z
      .array(
        z
          .number()
          .int('Estimated minutes must be integers')
          .positive('Estimated minutes must be positive')
          .max(
            MAX_ESTIMATED_MINUTES,
            `Estimated minutes must not exceed ${MAX_ESTIMATED_MINUTES}`
          )
      )
      .min(1, 'At least one estimated duration is required'),
    cycle: z.object({
      phases: z
        .array(breathingPhaseSchema)
        .min(2, 'A breathing cycle must contain at least two phases'),
      repeatUntilSessionEnds: z.literal(true),
    }),
    safetyNotes: z
      .array(z.string().min(1))
      .min(1, 'At least one safety note is required'),
    hasBreathHold: z.boolean(),
    isFeatured: z.boolean().optional(),
    sortOrder: z.number().int().nonnegative(),
  })
  .superRefine((technique, ctx) => {
    const phaseIds = new Set<string>();
    let containsHoldPhase = false;

    technique.cycle.phases.forEach((phase, index) => {
      if (phaseIds.has(phase.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cycle', 'phases', index, 'id'],
          message: `Duplicate phase id "${phase.id}" within technique "${technique.id}"`,
        });
      }
      phaseIds.add(phase.id);

      if (phase.type === 'hold') {
        containsHoldPhase = true;
        if (phase.isSkippable !== true) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cycle', 'phases', index, 'isSkippable'],
            message: `Hold phase "${phase.id}" in technique "${technique.id}" must have isSkippable set to true`,
          });
        }
      }
    });

    if (technique.hasBreathHold !== containsHoldPhase) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hasBreathHold'],
        message: `hasBreathHold (${technique.hasBreathHold}) does not match cycle phases (${containsHoldPhase}) for technique "${technique.id}"`,
      });
    }
  });

export const breathingTechniqueCatalogSchema = z
  .array(breathingTechniqueSchema)
  .min(1, 'Technique catalogue must contain at least one technique')
  .superRefine((techniques, ctx) => {
    const seenIds = new Set<string>();
    const seenSlugs = new Set<string>();

    techniques.forEach((technique, index) => {
      if (seenIds.has(technique.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'id'],
          message: `Duplicate technique id "${technique.id}"`,
        });
      }
      seenIds.add(technique.id);

      if (seenSlugs.has(technique.slug)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'slug'],
          message: `Duplicate technique slug "${technique.slug}"`,
        });
      }
      seenSlugs.add(technique.slug);
    });
  });

export type CatalogParseResult =
  | { ok: true; techniques: BreathingTechnique[] }
  | { ok: false; error: string };

export function parseTechniqueCatalog(raw: unknown): CatalogParseResult {
  const result = breathingTechniqueCatalogSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    return {
      ok: false,
      error: `Invalid breathing technique catalogue: ${details}`,
    };
  }

  const sorted = [...result.data].sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    ok: true,
    techniques: sorted,
  };
}
