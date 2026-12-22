import type {
  BreathingPhase,
  BreathingPhaseType,
  BreathingTechnique,
} from './types';

export interface SessionClock {
  nowMs: () => number;
}

export const systemSessionClock: SessionClock = {
  nowMs: () => Date.now(),
};

export type SessionEngineStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'ended-early'
  | 'interrupted';

export interface SessionConfig {
  sessionId: string;
  technique: BreathingTechnique;
  targetDurationSeconds: number;
}

export interface SessionSnapshot {
  sessionId: string;
  status: SessionEngineStatus;
  techniqueId: string;
  techniqueSlug: string;
  phaseIndex: number;
  phase: BreathingPhase;
  phaseType: BreathingPhaseType;
  phaseDurationSeconds: number;
  phaseElapsedSeconds: number;
  phaseRemainingSeconds: number;
  phaseProgress: number; // 0..1
  elapsedSeconds: number;
  targetDurationSeconds: number;
  completedCycles: number;
  cycleProgress: number; // 0..1
  canSkipCurrentPhase: boolean;
  startedAtIso: string | null;
  endedAtIso: string | null;
}

export type SessionListener = (snapshot: SessionSnapshot) => void;

export interface SessionEngine {
  start: () => SessionSnapshot;
  pause: () => SessionSnapshot;
  resume: () => SessionSnapshot;
  skipCurrentPhase: () => SessionSnapshot;
  end: () => SessionSnapshot;
  markInterrupted: () => SessionSnapshot;
  tick: () => SessionSnapshot;
  getSnapshot: () => SessionSnapshot;
  subscribe: (listener: SessionListener) => () => void;
  dispose: () => void;
}

function isTerminalStatus(status: SessionEngineStatus): boolean {
  return (
    status === 'completed' ||
    status === 'ended-early' ||
    status === 'interrupted'
  );
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function createSession(
  config: SessionConfig,
  clock: SessionClock = systemSessionClock
): SessionEngine {
  const { sessionId, technique, targetDurationSeconds } = config;
  const phases = technique.cycle.phases;

  if (phases.length < 2) {
    throw new Error('Technique must have at least two phases');
  }
  if (!Number.isFinite(targetDurationSeconds) || targetDurationSeconds <= 0) {
    throw new Error('targetDurationSeconds must be a positive finite number');
  }

  let status: SessionEngineStatus = 'idle';
  let phaseIndex = 0;
  let completedCycles = 0;
  let startedAtMs: number | null = null;
  let endedAtMs: number | null = null;
  let phaseStartedAtMs = 0;
  let pausedAtMs: number | null = null;
  // Accumulated active breathing milliseconds from prior phases (excludes skipped time).
  let accumulatedBreathingMs = 0;
  let disposed = false;

  const listeners = new Set<SessionListener>();

  const buildSnapshot = (nowMs: number): SessionSnapshot => {
    const currentPhase = phases[phaseIndex];
    const phaseDurationMs = currentPhase.durationSeconds * 1000;

    let currentPhaseElapsedMs = 0;
    if (status === 'running') {
      currentPhaseElapsedMs = Math.max(0, nowMs - phaseStartedAtMs);
    } else if (status === 'paused' && pausedAtMs !== null) {
      currentPhaseElapsedMs = Math.max(0, pausedAtMs - phaseStartedAtMs);
    } else if (isTerminalStatus(status) && endedAtMs !== null) {
      currentPhaseElapsedMs = Math.max(0, endedAtMs - phaseStartedAtMs);
    }

    const clampedPhaseElapsedMs = Math.min(currentPhaseElapsedMs, phaseDurationMs);
    const phaseRemainingMs = Math.max(0, phaseDurationMs - clampedPhaseElapsedMs);
    const totalElapsedMs =
      status === 'idle' ? 0 : accumulatedBreathingMs + currentPhaseElapsedMs;

    const cycleProgress = clamp01(
      (phaseIndex + clampedPhaseElapsedMs / phaseDurationMs) / phases.length
    );

    return {
      sessionId,
      status,
      techniqueId: technique.id,
      techniqueSlug: technique.slug,
      phaseIndex,
      phase: currentPhase,
      phaseType: currentPhase.type,
      phaseDurationSeconds: currentPhase.durationSeconds,
      phaseElapsedSeconds: clampedPhaseElapsedMs / 1000,
      phaseRemainingSeconds: phaseRemainingMs / 1000,
      phaseProgress: clamp01(clampedPhaseElapsedMs / phaseDurationMs),
      elapsedSeconds: totalElapsedMs / 1000,
      targetDurationSeconds,
      completedCycles,
      cycleProgress,
      canSkipCurrentPhase:
        status === 'running' && currentPhase.isSkippable === true,
      startedAtIso:
        startedAtMs !== null ? new Date(startedAtMs).toISOString() : null,
      endedAtIso: endedAtMs !== null ? new Date(endedAtMs).toISOString() : null,
    };
  };

  const notify = (snapshot: SessionSnapshot): void => {
    if (disposed) return;
    for (const listener of listeners) {
      listener(snapshot);
    }
  };

  const advanceToNow = (nowMs: number): void => {
    if (status !== 'running') return;

    const targetMs = targetDurationSeconds * 1000;

    // Walk phase boundaries deterministically and stop at exact targetDurationSeconds.
    while (status === 'running') {
      const currentPhase = phases[phaseIndex];
      const phaseDurationMs = currentPhase.durationSeconds * 1000;
      const remainingTargetMs = Math.max(0, targetMs - accumulatedBreathingMs);

      if (remainingTargetMs <= phaseDurationMs) {
        const targetEndMs = phaseStartedAtMs + remainingTargetMs;
        if (nowMs < targetEndMs) {
          break;
        }
        if (
          remainingTargetMs === phaseDurationMs &&
          phaseIndex === phases.length - 1
        ) {
          completedCycles += 1;
        }
        status = 'completed';
        endedAtMs = targetEndMs;
        break;
      }

      const phaseEndMs = phaseStartedAtMs + phaseDurationMs;
      if (nowMs < phaseEndMs) {
        break;
      }

      accumulatedBreathingMs += phaseDurationMs;
      phaseStartedAtMs = phaseEndMs;

      const isLastPhaseInCycle = phaseIndex === phases.length - 1;
      if (isLastPhaseInCycle) {
        completedCycles += 1;
        phaseIndex = 0;
      } else {
        phaseIndex += 1;
      }
    }
  };

  const start = (): SessionSnapshot => {
    if (disposed || status !== 'idle') {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    status = 'running';
    startedAtMs = nowMs;
    phaseStartedAtMs = nowMs;
    phaseIndex = 0;
    completedCycles = 0;
    accumulatedBreathingMs = 0;
    pausedAtMs = null;
    endedAtMs = null;

    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const pause = (): SessionSnapshot => {
    if (disposed || status !== 'running') {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    advanceToNow(nowMs);
    if (status !== 'running') {
      const snapshot = buildSnapshot(nowMs);
      notify(snapshot);
      return snapshot;
    }

    status = 'paused';
    pausedAtMs = nowMs;
    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const resume = (): SessionSnapshot => {
    if (disposed || status !== 'paused' || pausedAtMs === null) {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    const pausedDurationMs = Math.max(0, nowMs - pausedAtMs);
    phaseStartedAtMs += pausedDurationMs;
    pausedAtMs = null;
    status = 'running';

    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const skipCurrentPhase = (): SessionSnapshot => {
    if (disposed || status !== 'running') {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    advanceToNow(nowMs);
    if (status !== 'running') {
      const snapshot = buildSnapshot(nowMs);
      notify(snapshot);
      return snapshot;
    }

    const currentPhase = phases[phaseIndex];
    if (currentPhase.isSkippable !== true) {
      return buildSnapshot(nowMs);
    }

    // Record only the actual time spent before skipping; never add skipped duration.
    const spentBeforeSkipMs = Math.max(0, nowMs - phaseStartedAtMs);
    accumulatedBreathingMs += spentBeforeSkipMs;
    phaseStartedAtMs = nowMs;

    const isLastPhaseInCycle = phaseIndex === phases.length - 1;
    if (accumulatedBreathingMs >= targetDurationSeconds * 1000) {
      if (isLastPhaseInCycle) {
        completedCycles += 1;
      }
      status = 'completed';
      endedAtMs = nowMs;
    } else if (isLastPhaseInCycle) {
      completedCycles += 1;
      phaseIndex = 0;
    } else {
      phaseIndex += 1;
    }

    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const end = (): SessionSnapshot => {
    if (disposed || status === 'idle' || isTerminalStatus(status)) {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    if (status === 'running') {
      advanceToNow(nowMs);
      if (isTerminalStatus(status)) {
        const snapshot = buildSnapshot(nowMs);
        notify(snapshot);
        return snapshot;
      }
      accumulatedBreathingMs += Math.max(0, nowMs - phaseStartedAtMs);
      phaseStartedAtMs = nowMs;
    } else if (status === 'paused' && pausedAtMs !== null) {
      accumulatedBreathingMs += Math.max(0, pausedAtMs - phaseStartedAtMs);
      phaseStartedAtMs = nowMs;
      pausedAtMs = null;
    }

    status = 'ended-early';
    endedAtMs = nowMs;
    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const markInterrupted = (): SessionSnapshot => {
    if (disposed || status === 'idle' || isTerminalStatus(status)) {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    if (status === 'running') {
      accumulatedBreathingMs += Math.max(0, nowMs - phaseStartedAtMs);
      phaseStartedAtMs = nowMs;
    } else if (status === 'paused' && pausedAtMs !== null) {
      accumulatedBreathingMs += Math.max(0, pausedAtMs - phaseStartedAtMs);
      phaseStartedAtMs = nowMs;
      pausedAtMs = null;
    }

    status = 'interrupted';
    endedAtMs = nowMs;
    const snapshot = buildSnapshot(nowMs);
    notify(snapshot);
    return snapshot;
  };

  const tick = (): SessionSnapshot => {
    if (disposed) {
      return buildSnapshot(clock.nowMs());
    }
    const nowMs = clock.nowMs();
    const prevPhaseIndex = phaseIndex;
    const prevCycles = completedCycles;
    const prevStatus = status;

    advanceToNow(nowMs);
    const snapshot = buildSnapshot(nowMs);

    if (
      status !== prevStatus ||
      phaseIndex !== prevPhaseIndex ||
      completedCycles !== prevCycles
    ) {
      notify(snapshot);
    }

    return snapshot;
  };

  const getSnapshot = (): SessionSnapshot => buildSnapshot(clock.nowMs());

  const subscribe = (listener: SessionListener): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const dispose = (): void => {
    disposed = true;
    listeners.clear();
  };

  return {
    start,
    pause,
    resume,
    skipCurrentPhase,
    end,
    markInterrupted,
    tick,
    getSnapshot,
    subscribe,
    dispose,
  };
}
