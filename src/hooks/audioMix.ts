import type { SessionSnapshot } from '@/domain/breathing/sessionEngine';
import type { AmbientSoundscapeId, AudioMixMode } from '@/storage/models';

export const AUDIO_MIX_MODES: readonly {
  id: AudioMixMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'balanced',
    label: 'Balanced',
    shortLabel: 'Balanced',
    description: 'Soft transition cues with auto-ducked ambient music.',
  },
  {
    id: 'ambient-only',
    label: 'Pure Ambient',
    shortLabel: 'Ambient',
    description: 'Ambient volume swells with your breath; no cue clash.',
  },
  {
    id: 'cues-only',
    label: 'Cues Only',
    shortLabel: 'Cues',
    description: 'Clear phase guidance without background music.',
  },
];

// Cue envelope constants
const BALANCED_CUE_PEAK = 0.36;
const BALANCED_CUE_FADE_IN_S = 0.28;
const BALANCED_CUE_HOLD_END_S = 1.1;
const BALANCED_CUE_FADE_OUT_END_S = 2.0;

const SOLO_CUE_FADE_IN_S = 0.22;
const SOLO_CUE_FADE_OUT_MAX_S = 0.4;

// Ambient envelope constants
const BALANCED_AMBIENT_BASE = 0.38;
const BALANCED_AMBIENT_DUCKED = 0.22;
const DUCK_WINDOW_S = 1.65;
const DUCK_RELEASE_S = 0.7;

const SWELL_INHALE_MIN = 0.2;
const SWELL_INHALE_MAX = 0.5;
const SWELL_HOLD = 0.44;
const SWELL_EXHALE_START = 0.44;
const SWELL_EXHALE_END = 0.16;
const SWELL_REST = 0.18;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function getAudioMixLabel(mode: AudioMixMode, short = false): string {
  const item = AUDIO_MIX_MODES.find((m) => m.id === mode);
  if (!item) return 'Balanced';
  return short ? item.shortLabel : item.label;
}

export function getNextAudioMixMode(current: AudioMixMode): AudioMixMode {
  const index = AUDIO_MIX_MODES.findIndex((m) => m.id === current);
  const nextIndex = (index + 1) % AUDIO_MIX_MODES.length;
  return AUDIO_MIX_MODES[nextIndex]?.id ?? 'balanced';
}

export function getRecommendedMixModeForSoundscape(
  soundscapeId: AmbientSoundscapeId
): AudioMixMode {
  if (soundscapeId === 'none') return 'cues-only';
  if (soundscapeId === 'drone') return 'ambient-only';
  return 'balanced';
}

export function computeCueEnvelopeVolume(options: {
  phaseElapsedSeconds: number;
  phaseRemainingSeconds: number;
  phaseDurationSeconds: number;
  hasAmbient: boolean;
  mixMode: AudioMixMode;
}): number {
  const {
    phaseElapsedSeconds,
    phaseRemainingSeconds,
    phaseDurationSeconds,
    hasAmbient,
    mixMode,
  } = options;

  if (
    !Number.isFinite(phaseDurationSeconds) ||
    phaseDurationSeconds <= 0 ||
    phaseRemainingSeconds <= 0
  ) {
    return 0;
  }

  const effectiveAmbient = hasAmbient && mixMode !== 'cues-only';
  if (hasAmbient && mixMode === 'ambient-only') {
    return 0;
  }

  const elapsed = Math.max(0, phaseElapsedSeconds);
  const remaining = Math.max(0, phaseRemainingSeconds);

  if (effectiveAmbient) {
    // Soft transition lead-in: fade in, gentle brief hold, fade out early so ambient shines.
    const fadeOutEnd = Math.min(BALANCED_CUE_FADE_OUT_END_S, phaseDurationSeconds);
    const holdEnd = Math.min(BALANCED_CUE_HOLD_END_S, fadeOutEnd * 0.55);
    const fadeInEnd = Math.min(BALANCED_CUE_FADE_IN_S, holdEnd);

    if (elapsed >= fadeOutEnd) {
      return 0;
    }

    let envelope = 1;
    if (fadeInEnd > 0 && elapsed < fadeInEnd) {
      envelope = easeInOutSine(elapsed / fadeInEnd);
    } else if (elapsed > holdEnd) {
      const outSpan = Math.max(0.01, fadeOutEnd - holdEnd);
      envelope = 1 - easeInOutSine((elapsed - holdEnd) / outSpan);
    }

    // Also guard end of very short phases.
    const tailWindow = Math.min(0.25, phaseDurationSeconds * 0.2);
    if (tailWindow > 0 && remaining < tailWindow) {
      envelope = Math.min(envelope, remaining / tailWindow);
    }

    return clamp01(envelope * BALANCED_CUE_PEAK);
  }

  // Solo cues (no ambient bed or cues-only mode): clean fade-in + fade-out at full clarity.
  const fadeInWindow = Math.min(SOLO_CUE_FADE_IN_S, phaseDurationSeconds * 0.15);
  const fadeOutWindow = Math.min(
    SOLO_CUE_FADE_OUT_MAX_S,
    phaseDurationSeconds * 0.25
  );

  let envelope = 1;
  if (fadeInWindow > 0 && elapsed < fadeInWindow) {
    envelope = Math.min(envelope, easeInOutSine(elapsed / fadeInWindow));
  }
  if (fadeOutWindow > 0 && remaining < fadeOutWindow) {
    envelope = Math.min(envelope, remaining / fadeOutWindow);
  }

  return clamp01(envelope);
}

export function computeAmbientTargetVolume(options: {
  snapshot: SessionSnapshot | null;
  soundscapeId: AmbientSoundscapeId;
  mixMode: AudioMixMode;
  soundEnabled: boolean;
}): number {
  const { snapshot, soundscapeId, mixMode, soundEnabled } = options;

  if (
    soundscapeId === 'none' ||
    mixMode === 'cues-only' ||
    !snapshot ||
    snapshot.status !== 'running'
  ) {
    return 0;
  }

  const progress = clamp01(snapshot.phaseProgress);

  if (mixMode === 'ambient-only') {
    // Breath-synced ambient swell: the soundscape itself guides your breath.
    switch (snapshot.phaseType) {
      case 'inhale':
        return (
          SWELL_INHALE_MIN +
          (SWELL_INHALE_MAX - SWELL_INHALE_MIN) * easeInOutSine(progress)
        );
      case 'hold':
        return SWELL_HOLD;
      case 'exhale':
        return (
          SWELL_EXHALE_START +
          (SWELL_EXHALE_END - SWELL_EXHALE_START) * easeInOutSine(progress)
        );
      case 'rest':
        return SWELL_REST;
    }
  }

  // Balanced mode: steady calm bed with smooth auto-ducking during phase cue lead-ins.
  if (!soundEnabled) {
    return BALANCED_AMBIENT_BASE;
  }

  const elapsed = Math.max(0, snapshot.phaseElapsedSeconds);
  if (elapsed < DUCK_WINDOW_S) {
    return BALANCED_AMBIENT_DUCKED;
  }
  if (elapsed < DUCK_WINDOW_S + DUCK_RELEASE_S) {
    const t = easeInOutSine((elapsed - DUCK_WINDOW_S) / DUCK_RELEASE_S);
    return (
      BALANCED_AMBIENT_DUCKED +
      (BALANCED_AMBIENT_BASE - BALANCED_AMBIENT_DUCKED) * t
    );
  }
  return BALANCED_AMBIENT_BASE;
}

export function stepVolumeToward(
  current: number,
  target: number,
  maxStep: number
): number {
  const safeCurrent = clamp01(current);
  const safeTarget = clamp01(target);
  const safeStep = Math.max(0, maxStep);
  const diff = safeTarget - safeCurrent;
  if (Math.abs(diff) <= safeStep) {
    return safeTarget;
  }
  return clamp01(safeCurrent + Math.sign(diff) * safeStep);
}
