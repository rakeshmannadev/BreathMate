import bundledTechniques from '@/data/breathing-techniques.json';
import {
  MAX_PHASE_DURATION_SECONDS,
  parseTechniqueCatalog,
} from '@/domain/breathing/catalogSchema';

function cloneBundled() {
  return JSON.parse(JSON.stringify(bundledTechniques)) as Record<
    string,
    unknown
  >[];
}

describe('catalogSchema / parseTechniqueCatalog', () => {
  it('validates the bundled breathing-techniques.json catalogue', () => {
    const result = parseTechniqueCatalog(bundledTechniques);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.techniques).toHaveLength(10);
    expect(result.techniques.map((t) => t.slug)).toEqual([
      'gentle-paced-breathing',
      'extended-exhale',
      'four-seven-eight',
      'box-breathing',
      'physiological-sigh',
      'coherent-breathing',
      'sama-vritti',
      'morning-energy-breath',
      'sleep-drift',
      'post-meeting-reset',
    ]);
  });

  it('rejects duplicate technique IDs', () => {
    const data = cloneBundled();
    data[1].id = data[0].id;

    const result = parseTechniqueCatalog(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('Duplicate technique id');
  });

  it('rejects duplicate technique slugs', () => {
    const data = cloneBundled();
    data[1].slug = data[0].slug;

    const result = parseTechniqueCatalog(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('Duplicate technique slug');
  });

  it('requires at least two phases per cycle', () => {
    const data = cloneBundled();
    const cycle = data[0].cycle as { phases: unknown[]; repeatUntilSessionEnds: true };
    cycle.phases = [cycle.phases[0]];

    const result = parseTechniqueCatalog(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('at least two phases');
  });

  it('rejects non-positive, non-finite, or excessive phase durations', () => {
    for (const invalidDuration of [0, -3, Number.NaN, MAX_PHASE_DURATION_SECONDS + 1]) {
      const data = cloneBundled();
      const cycle = data[0].cycle as { phases: { durationSeconds: number }[] };
      cycle.phases[0].durationSeconds = invalidDuration;

      const result = parseTechniqueCatalog(data);
      expect(result.ok).toBe(false);
    }
  });

  it('requires every hold phase to be marked isSkippable: true', () => {
    const data = cloneBundled();
    const fourSevenEight = data.find((t) => t.slug === 'four-seven-eight')!;
    const cycle = fourSevenEight.cycle as {
      phases: { type: string; isSkippable?: boolean }[];
    };
    const holdPhase = cycle.phases.find((p) => p.type === 'hold')!;
    holdPhase.isSkippable = false;

    const result = parseTechniqueCatalog(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('isSkippable');
  });

  it('rejects mismatched hasBreathHold flag', () => {
    const data = cloneBundled();
    data[0].hasBreathHold = true; // gentle-paced-breathing has no hold phase

    const result = parseTechniqueCatalog(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('hasBreathHold');
  });

  it('rejects empty or invalid estimatedMinutes', () => {
    const emptyData = cloneBundled();
    emptyData[0].estimatedMinutes = [];
    expect(parseTechniqueCatalog(emptyData).ok).toBe(false);

    const negativeData = cloneBundled();
    negativeData[0].estimatedMinutes = [-1, 3];
    expect(parseTechniqueCatalog(negativeData).ok).toBe(false);
  });

  it('rejects unknown phase types, categories, channels, and visualStates', () => {
    const badType = cloneBundled();
    (badType[0].cycle as { phases: { type: string }[] }).phases[0].type = 'gasp';
    expect(parseTechniqueCatalog(badType).ok).toBe(false);

    const badCategory = cloneBundled();
    badCategory[0].category = 'medical';
    expect(parseTechniqueCatalog(badCategory).ok).toBe(false);

    const badChannel = cloneBundled();
    (badChannel[0].cycle as { phases: { channel: string }[] }).phases[0].channel =
      'ear';
    expect(parseTechniqueCatalog(badChannel).ok).toBe(false);

    const badVisual = cloneBundled();
    (
      badVisual[0].cycle as { phases: { visualState: string }[] }
    ).phases[0].visualState = 'flash';
    expect(parseTechniqueCatalog(badVisual).ok).toBe(false);
  });

  it('requires version to be a positive integer', () => {
    for (const badVersion of [0, -1, 1.5]) {
      const data = cloneBundled();
      data[0].version = badVersion;
      expect(parseTechniqueCatalog(data).ok).toBe(false);
    }
  });
});
