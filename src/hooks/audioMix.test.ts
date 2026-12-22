import type { SessionSnapshot } from '@/domain/breathing/sessionEngine';
import {
  computeAmbientTargetVolume,
  computeCueEnvelopeVolume,
  getNextAudioMixMode,
  getRecommendedMixModeForSoundscape,
  stepVolumeToward,
} from '@/hooks/audioMix';

function makeSnap(overrides: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    sessionId: 's-mix-1',
    status: 'running',
    techniqueId: 't1',
    techniqueSlug: 'gentle-paced-breathing',
    phaseIndex: 0,
    phase: {
      id: 'inhale',
      type: 'inhale',
      durationSeconds: 4,
      instruction: 'Breathe in',
      channel: 'comfortable',
      visualState: 'expand',
    },
    phaseType: 'inhale',
    phaseDurationSeconds: 4,
    phaseElapsedSeconds: 0,
    phaseRemainingSeconds: 4,
    phaseProgress: 0,
    elapsedSeconds: 0,
    targetDurationSeconds: 60,
    completedCycles: 0,
    cycleProgress: 0,
    canSkipCurrentPhase: false,
    startedAtIso: '2026-12-22T12:00:00.000Z',
    endedAtIso: null,
    ...overrides,
  };
}

describe('audioMix', () => {
  it('recommends ambient-only for pitched drone and balanced for nature tracks', () => {
    expect(getRecommendedMixModeForSoundscape('drone')).toBe('ambient-only');
    expect(getRecommendedMixModeForSoundscape('rain')).toBe('balanced');
    expect(getRecommendedMixModeForSoundscape('ocean')).toBe('balanced');
    expect(getRecommendedMixModeForSoundscape('forest')).toBe('balanced');
    expect(getRecommendedMixModeForSoundscape('none')).toBe('cues-only');
  });

  it('cycles audio mix modes cleanly', () => {
    expect(getNextAudioMixMode('balanced')).toBe('ambient-only');
    expect(getNextAudioMixMode('ambient-only')).toBe('cues-only');
    expect(getNextAudioMixMode('cues-only')).toBe('balanced');
  });

  it('mutes phase cues in ambient-only mode when ambient is active', () => {
    expect(
      computeCueEnvelopeVolume({
        phaseElapsedSeconds: 0.5,
        phaseRemainingSeconds: 3.5,
        phaseDurationSeconds: 4,
        hasAmbient: true,
        mixMode: 'ambient-only',
      })
    ).toBe(0);
  });

  it('uses soft, short transition-only cue envelope in balanced mode with ambient', () => {
    const start = computeCueEnvelopeVolume({
      phaseElapsedSeconds: 0,
      phaseRemainingSeconds: 4,
      phaseDurationSeconds: 4,
      hasAmbient: true,
      mixMode: 'balanced',
    });
    const peak = computeCueEnvelopeVolume({
      phaseElapsedSeconds: 0.6,
      phaseRemainingSeconds: 3.4,
      phaseDurationSeconds: 4,
      hasAmbient: true,
      mixMode: 'balanced',
    });
    const tail = computeCueEnvelopeVolume({
      phaseElapsedSeconds: 2.5,
      phaseRemainingSeconds: 1.5,
      phaseDurationSeconds: 4,
      hasAmbient: true,
      mixMode: 'balanced',
    });

    expect(start).toBe(0);
    expect(peak).toBeCloseTo(0.36, 2);
    expect(tail).toBe(0);
  });

  it('ducks ambient during cues in balanced mode and blooms back after', () => {
    const ducked = computeAmbientTargetVolume({
      snapshot: makeSnap({ phaseElapsedSeconds: 0.4, phaseRemainingSeconds: 3.6 }),
      soundscapeId: 'rain',
      mixMode: 'balanced',
      soundEnabled: true,
    });
    const bloomed = computeAmbientTargetVolume({
      snapshot: makeSnap({ phaseElapsedSeconds: 3.0, phaseRemainingSeconds: 1.0 }),
      soundscapeId: 'rain',
      mixMode: 'balanced',
      soundEnabled: true,
    });

    expect(ducked).toBeCloseTo(0.22, 2);
    expect(bloomed).toBeCloseTo(0.38, 2);
    expect(bloomed).toBeGreaterThan(ducked);
  });

  it('swells ambient volume with inhale and lowers on exhale in ambient-only mode', () => {
    const inhaleStart = computeAmbientTargetVolume({
      snapshot: makeSnap({ phaseType: 'inhale', phaseProgress: 0 }),
      soundscapeId: 'drone',
      mixMode: 'ambient-only',
      soundEnabled: false,
    });
    const inhaleEnd = computeAmbientTargetVolume({
      snapshot: makeSnap({ phaseType: 'inhale', phaseProgress: 1 }),
      soundscapeId: 'drone',
      mixMode: 'ambient-only',
      soundEnabled: false,
    });
    const exhaleEnd = computeAmbientTargetVolume({
      snapshot: makeSnap({ phaseType: 'exhale', phaseProgress: 1 }),
      soundscapeId: 'drone',
      mixMode: 'ambient-only',
      soundEnabled: false,
    });

    expect(inhaleEnd).toBeGreaterThan(inhaleStart);
    expect(exhaleEnd).toBeLessThan(inhaleEnd);
  });

  it('ramps volume smoothly without overshooting', () => {
    expect(stepVolumeToward(0, 0.4, 0.05)).toBeCloseTo(0.05, 5);
    expect(stepVolumeToward(0.38, 0.4, 0.05)).toBeCloseTo(0.4, 5);
    expect(stepVolumeToward(0.4, 0, 0.1)).toBeCloseTo(0.3, 5);
  });
});
