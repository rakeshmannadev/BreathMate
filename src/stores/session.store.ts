import type { AppStateStatus } from 'react-native';
import { create } from 'zustand';

import {
  type SessionClock,
  type SessionEngine,
  type SessionSnapshot,
  createSession,
  systemSessionClock,
} from '@/domain/breathing/sessionEngine';
import type { BreathingTechnique } from '@/domain/breathing/types';
import {
  type LocalDayInfo,
  buildInterruptedRecordFromCheckpoint,
  buildSessionRecord,
  getLocalDayInfo,
} from '@/domain/sessions/sessionRecord';
import {
  type BreathingSessionRecord,
  type MoodFeel,
  type SessionsRepository,
  storageRepositories,
} from '@/storage';
import { useHistoryStore } from '@/stores/history.store';
import { useProgramsStore } from '@/stores/programs.store';

function generateSessionId(nowMs: number): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `session-${nowMs}-${randomPart}`;
}

export interface SessionStoreDependencies {
  sessionsRepo?: SessionsRepository;
  clock?: SessionClock;
  moodBefore?: MoodFeel;
  programId?: string;
  programDay?: number;
}

export interface SessionStoreState {
  technique: BreathingTechnique | null;
  snapshot: SessionSnapshot | null;
  lastSavedRecord: BreathingSessionRecord | null;
  moodBefore: MoodFeel | null;
  persistenceError: string | null;
  startSession: (
    technique: BreathingTechnique,
    minutes: number,
    deps?: SessionStoreDependencies
  ) => Promise<void>;
  pauseSession: () => void;
  resumeSession: () => void;
  skipHold: () => void;
  endSession: () => Promise<void>;
  recordMoodAfter: (mood: MoodFeel) => Promise<void>;
  refreshTick: () => void;
  handleAppStateChange: (nextAppState: AppStateStatus) => void;
  closeSession: () => void;
}

let activeEngine: SessionEngine | null = null;
let activeTechnique: BreathingTechnique | null = null;
let activeDayInfo: LocalDayInfo | null = null;
let activeMoodBefore: MoodFeel | undefined;
let activeProgramContext: { programId?: string; programDay?: number } | undefined;
let activeRepo: SessionsRepository = storageRepositories.sessions;
let activeClock: SessionClock = systemSessionClock;
let unsubscribeEngine: (() => void) | null = null;
const persistedSessionPromises = new Map<
  string,
  Promise<BreathingSessionRecord | null>
>();

async function persistTerminalSnapshot(
  snapshot: SessionSnapshot
): Promise<BreathingSessionRecord | null> {
  if (
    snapshot.status !== 'completed' &&
    snapshot.status !== 'ended-early' &&
    snapshot.status !== 'interrupted'
  ) {
    return null;
  }

  const existingPromise = persistedSessionPromises.get(snapshot.sessionId);
  if (existingPromise) {
    return existingPromise;
  }

  if (!activeTechnique) {
    return null;
  }

  const technique = activeTechnique;
  const repo = activeRepo;
  const clock = activeClock;
  const dayInfoSnapshot = activeDayInfo;
  const moodBeforeSnapshot = activeMoodBefore;
  const programSnapshot = activeProgramContext;

  const task = (async (): Promise<BreathingSessionRecord | null> => {
    const nowIso = new Date(clock.nowMs()).toISOString();
    const dayInfo = dayInfoSnapshot ?? getLocalDayInfo(clock.nowMs());
    const record = buildSessionRecord(
      snapshot,
      technique,
      snapshot.status as 'completed' | 'ended-early' | 'interrupted',
      dayInfo,
      nowIso,
      moodBeforeSnapshot,
      programSnapshot
    );

    const saveResult = await repo.addSession(record);
    await repo.clearActiveCheckpoint();

    if (!saveResult.ok) {
      useSessionStore.setState({
        persistenceError: saveResult.error ?? 'Failed to save session record.',
      });
      return null;
    }

    useHistoryStore.getState().prependRecord(record);
    if (
      record.status === 'completed' &&
      record.programId &&
      record.programDay
    ) {
      void useProgramsStore
        .getState()
        .markDayCompleted(record.programId, record.programDay);
    }
    useSessionStore.setState({
      lastSavedRecord: record,
      persistenceError: null,
    });
    return record;
  })();

  persistedSessionPromises.set(snapshot.sessionId, task);
  return task;
}

export async function reconcileInterruptedSessionCheckpoint(
  repo: SessionsRepository = storageRepositories.sessions,
  clock: SessionClock = systemSessionClock
): Promise<BreathingSessionRecord | null> {
  const checkpointResult = await repo.getActiveCheckpoint();
  if (!checkpointResult.ok || !checkpointResult.data) {
    return null;
  }

  const endedAtIso = new Date(clock.nowMs()).toISOString();
  const interruptedRecord = buildInterruptedRecordFromCheckpoint(
    checkpointResult.data,
    endedAtIso
  );
  await repo.addSession(interruptedRecord);
  await repo.clearActiveCheckpoint();
  return interruptedRecord;
}

export const useSessionStore = create<SessionStoreState>((set) => ({
  technique: null,
  snapshot: null,
  lastSavedRecord: null,
  moodBefore: null,
  persistenceError: null,

  startSession: async (technique, minutes, deps = {}) => {
    if (unsubscribeEngine) {
      unsubscribeEngine();
      unsubscribeEngine = null;
    }
    if (activeEngine) {
      activeEngine.dispose();
      activeEngine = null;
    }

    activeRepo = deps.sessionsRepo ?? storageRepositories.sessions;
    activeClock = deps.clock ?? systemSessionClock;
    activeTechnique = technique;
    activeMoodBefore = deps.moodBefore;
    activeProgramContext =
      deps.programId || deps.programDay
        ? { programId: deps.programId, programDay: deps.programDay }
        : undefined;

    const nowMs = activeClock.nowMs();
    const sessionId = generateSessionId(nowMs);
    const dayInfo = getLocalDayInfo(nowMs);
    activeDayInfo = dayInfo;

    const targetDurationSeconds = Math.max(1, Math.round(minutes * 60));
    const engine = createSession(
      { sessionId, technique, targetDurationSeconds },
      activeClock
    );
    activeEngine = engine;

    unsubscribeEngine = engine.subscribe((nextSnapshot) => {
      set({ snapshot: nextSnapshot });
      if (
        nextSnapshot.status === 'completed' ||
        nextSnapshot.status === 'ended-early' ||
        nextSnapshot.status === 'interrupted'
      ) {
        void persistTerminalSnapshot(nextSnapshot);
      }
    });

    const initialSnapshot = engine.start();
    set({
      technique,
      snapshot: initialSnapshot,
      lastSavedRecord: null,
      moodBefore: deps.moodBefore ?? null,
      persistenceError: null,
    });

    await activeRepo.setActiveCheckpoint({
      sessionId,
      techniqueId: technique.id,
      techniqueSlug: technique.slug,
      techniqueVersion: technique.version,
      techniqueNameSnapshot: technique.name,
      plannedDurationSeconds: targetDurationSeconds,
      startedAt: initialSnapshot.startedAtIso ?? new Date(nowMs).toISOString(),
      timezoneAtStart: dayInfo.timezone,
      localDayKey: dayInfo.localDayKey,
      ...(deps.moodBefore ? { moodBefore: deps.moodBefore } : {}),
      ...(deps.programId ? { programId: deps.programId } : {}),
      ...(deps.programDay ? { programDay: deps.programDay } : {}),
    });
  },

  pauseSession: () => {
    if (!activeEngine) return;
    activeEngine.pause();
  },

  resumeSession: () => {
    if (!activeEngine) return;
    activeEngine.resume();
  },

  skipHold: () => {
    if (!activeEngine) return;
    activeEngine.skipCurrentPhase();
  },

  endSession: async () => {
    if (!activeEngine) return;
    const next = activeEngine.end();
    await persistTerminalSnapshot(next);
  },

  recordMoodAfter: async (mood: MoodFeel) => {
    const state = useSessionStore.getState();
    let targetRecord = state.lastSavedRecord;
    if (!targetRecord && state.snapshot) {
      targetRecord = await persistTerminalSnapshot(state.snapshot);
    }
    if (!targetRecord) return;

    const repo = activeRepo;
    const updatedRes = await repo.updateSession(targetRecord.id, {
      moodAfter: mood,
    });
    if (updatedRes.ok && updatedRes.data) {
      useHistoryStore.getState().updateRecord(updatedRes.data);
      set({ lastSavedRecord: updatedRes.data, persistenceError: null });
    } else if (!updatedRes.ok) {
      set({
        persistenceError:
          updatedRes.error ?? 'Failed to save your post-session mood.',
      });
    }
  },

  refreshTick: () => {
    if (!activeEngine) return;
    const next = activeEngine.tick();
    if (next.status === 'running') {
      set({ snapshot: next });
    }
  },

  handleAppStateChange: (nextAppState: AppStateStatus) => {
    if (!activeEngine) return;
    const current = activeEngine.getSnapshot();
    if (
      current.status === 'running' &&
      (nextAppState === 'background' || nextAppState === 'inactive')
    ) {
      activeEngine.pause();
    }
  },

  closeSession: () => {
    if (unsubscribeEngine) {
      unsubscribeEngine();
      unsubscribeEngine = null;
    }
    if (activeEngine) {
      activeEngine.dispose();
      activeEngine = null;
    }
    activeTechnique = null;
    activeDayInfo = null;
    activeMoodBefore = undefined;
    activeProgramContext = undefined;
    set({
      technique: null,
      snapshot: null,
      lastSavedRecord: null,
      moodBefore: null,
      persistenceError: null,
    });
  },
}));
