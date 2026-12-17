export type BreathingPhaseType = 'inhale' | 'hold' | 'exhale' | 'rest';

export type BreathingChannel = 'nose' | 'mouth' | 'comfortable' | 'none';

export type VisualState = 'expand' | 'hold' | 'contract' | 'rest';

export type TechniqueCategory =
  | 'relaxation'
  | 'focus'
  | 'wind-down'
  | 'beginner';

export type TechniqueDifficulty = 'beginner' | 'intermediate';

export interface BreathingPhase {
  id: string;
  type: BreathingPhaseType;
  durationSeconds: number;
  instruction: string;
  shortInstruction?: string;
  channel: BreathingChannel;
  visualState: VisualState;
  isSkippable?: boolean;
}

export interface BreathingTechnique {
  id: string;
  slug: string;
  version: number;
  name: string;
  shortDescription: string;
  description: string;
  category: TechniqueCategory;
  tags: string[];
  difficulty: TechniqueDifficulty;
  estimatedMinutes: number[];
  cycle: {
    phases: BreathingPhase[];
    repeatUntilSessionEnds: true;
  };
  safetyNotes: string[];
  hasBreathHold: boolean;
  isFeatured?: boolean;
  sortOrder: number;
}
