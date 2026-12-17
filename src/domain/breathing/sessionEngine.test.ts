import {
  type SessionClock,
  createSession,
} from '@/domain/breathing/sessionEngine';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';

function createFakeClock(initialMs = 1_700_000_000_000): SessionClock & {
  advanceSeconds: (seconds: number) => void;
} {
  let currentMs = initialMs;
  return {
    nowMs: () => currentMs,
    advanceSeconds: (seconds: number) => {
      currentMs += seconds * 1000;
    },
  };
}

describe('sessionEngine', () => {
  const gentleTechnique = techniqueCatalogService.getTechniqueBySlug(
    'gentle-paced-breathing'
  )!; // 4s inhale, 4s exhale (8s cycle)
  const fourSevenEight =
    techniqueCatalogService.getTechniqueBySlug('four-seven-eight')!; // 4s inhale, 7s hold (skippable), 8s exhale (19s cycle)

  it('starts in idle, transitions to running, pauses, resumes, and ends early', () => {
    const clock = createFakeClock();
    const engine = createSession(
      {
        sessionId: 's-1',
        technique: gentleTechnique,
        targetDurationSeconds: 60,
      },
      clock
    );

    expect(engine.getSnapshot().status).toBe('idle');
    expect(engine.getSnapshot().elapsedSeconds).toBe(0);

    const started = engine.start();
    expect(started.status).toBe('running');
    expect(started.phaseType).toBe('inhale');
    expect(started.phaseRemainingSeconds).toBe(4);

    clock.advanceSeconds(2);
    const paused = engine.pause();
    expect(paused.status).toBe('paused');
    expect(paused.phaseRemainingSeconds).toBe(2);
    expect(paused.elapsedSeconds).toBe(2);

    // Advancing clock while paused does not advance breathing time
    clock.advanceSeconds(10);
    expect(engine.tick().phaseRemainingSeconds).toBe(2);
    expect(engine.tick().elapsedSeconds).toBe(2);

    const resumed = engine.resume();
    expect(resumed.status).toBe('running');
    expect(resumed.phaseRemainingSeconds).toBe(2);

    clock.advanceSeconds(1);
    const ended = engine.end();
    expect(ended.status).toBe('ended-early');
    expect(ended.elapsedSeconds).toBe(3);

    // Subsequent end/pause/resume are no-ops
    expect(engine.end().status).toBe('ended-early');
    expect(engine.resume().status).toBe('ended-early');
    engine.dispose();
  });

  it('transitions phases at exact boundaries and completes at cycle boundary after target duration', () => {
    const clock = createFakeClock();
    const engine = createSession(
      {
        sessionId: 's-2',
        technique: gentleTechnique,
        targetDurationSeconds: 10, // 8s cycle -> cycle 1 ends at 8s (<10), cycle 2 ends at 16s (>=10)
      },
      clock
    );

    engine.start();

    clock.advanceSeconds(4);
    let snap = engine.tick();
    expect(snap.phaseType).toBe('exhale');
    expect(snap.phaseIndex).toBe(1);
    expect(snap.completedCycles).toBe(0);

    clock.advanceSeconds(4);
    snap = engine.tick();
    expect(snap.phaseType).toBe('inhale');
    expect(snap.completedCycles).toBe(1);
    expect(snap.status).toBe('running');

    // At 12s (mid-exhale of cycle 2), target 10s is reached, but must finish current cycle
    clock.advanceSeconds(4);
    snap = engine.tick();
    expect(snap.status).toBe('running');
    expect(snap.phaseType).toBe('exhale');

    // At 16s (cycle 2 boundary), completes cleanly
    clock.advanceSeconds(4);
    snap = engine.tick();
    expect(snap.status).toBe('completed');
    expect(snap.completedCycles).toBe(2);
    expect(snap.elapsedSeconds).toBe(16);
    engine.dispose();
  });

  it('handles delayed UI intervals without timer drift', () => {
    const clock = createFakeClock();
    const listener = jest.fn();
    const engine = createSession(
      {
        sessionId: 's-3',
        technique: gentleTechnique,
        targetDurationSeconds: 12,
      },
      clock
    );
    engine.subscribe(listener);
    engine.start();

    // Jump 20 seconds in one tick (exceeding 12s target during cycle 2, completes at 16s boundary)
    clock.advanceSeconds(20);
    const snap = engine.tick();
    expect(snap.status).toBe('completed');
    expect(snap.completedCycles).toBe(2);
    expect(snap.elapsedSeconds).toBe(16);

    // Calling tick again does not re-complete or re-notify
    const callCountAfterComplete = listener.mock.calls.length;
    engine.tick();
    expect(listener.mock.calls.length).toBe(callCountAfterComplete);
    engine.dispose();
  });

  it('allows skipping skippable hold phases without counting skipped time, and ignores skip on non-skippable phases', () => {
    const clock = createFakeClock();
    const engine = createSession(
      {
        sessionId: 's-4',
        technique: fourSevenEight,
        targetDurationSeconds: 15,
      },
      clock
    );

    engine.start();
    // Phase 0 is inhale (not skippable)
    expect(engine.getSnapshot().canSkipCurrentPhase).toBe(false);
    engine.skipCurrentPhase();
    expect(engine.getSnapshot().phaseType).toBe('inhale');

    // Advance 4s -> now in skippable hold phase (7s)
    clock.advanceSeconds(4);
    let snap = engine.tick();
    expect(snap.phaseType).toBe('hold');
    expect(snap.canSkipCurrentPhase).toBe(true);

    // Spend 1s in hold, then skip -> remaining 6s are NOT counted
    clock.advanceSeconds(1);
    snap = engine.skipCurrentPhase();
    expect(snap.phaseType).toBe('exhale');
    expect(snap.canSkipCurrentPhase).toBe(false);
    expect(snap.elapsedSeconds).toBe(5); // 4s inhale + 1s before skip

    // Finish 8s exhale -> cycle 1 completes (total 13s < 15s)
    clock.advanceSeconds(8);
    snap = engine.tick();
    expect(snap.completedCycles).toBe(1);
    expect(snap.elapsedSeconds).toBe(13);
    expect(snap.status).toBe('running');
    engine.dispose();
  });
});
