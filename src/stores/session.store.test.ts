import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import {
  createAppStorageRepositories,
  createInMemoryStorage,
} from '@/storage';
import {
  reconcileInterruptedSessionCheckpoint,
  useSessionStore,
} from '@/stores/session.store';

describe('useSessionStore & checkpoint recovery', () => {
  const gentleTechnique = techniqueCatalogService.getTechniqueBySlug(
    'gentle-paced-breathing'
  )!;

  afterEach(() => {
    useSessionStore.getState().closeSession();
  });

  it('auto-pauses on background AppState, saves ended-early once, and clears checkpoint', async () => {
    let nowMs = 1_700_000_000_000;
    const clock = { nowMs: () => nowMs };
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, () =>
      new Date(nowMs).toISOString()
    );

    await useSessionStore.getState().startSession(gentleTechnique, 1, {
      sessionsRepo: repos.sessions,
      clock,
    });

    expect(useSessionStore.getState().snapshot?.status).toBe('running');
    expect((await repos.sessions.getActiveCheckpoint()).data).not.toBeNull();

    nowMs += 3000;
    useSessionStore.getState().handleAppStateChange('background');
    expect(useSessionStore.getState().snapshot?.status).toBe('paused');

    useSessionStore.getState().resumeSession();
    expect(useSessionStore.getState().snapshot?.status).toBe('running');

    nowMs += 2000;
    await useSessionStore.getState().endSession();
    // Calling endSession twice must not duplicate records
    await useSessionStore.getState().endSession();

    expect(useSessionStore.getState().snapshot?.status).toBe('ended-early');
    expect((await repos.sessions.getActiveCheckpoint()).data).toBeNull();

    const history = await repos.sessions.getSessions();
    expect(history.data).toHaveLength(1);
    expect(history.data[0].status).toBe('ended-early');
    expect(history.data[0].actualDurationSeconds).toBe(5);
  });

  it('marks stale active checkpoint as interrupted on relaunch', async () => {
    let nowMs = 1_700_000_000_000;
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, () =>
      new Date(nowMs).toISOString()
    );

    await repos.sessions.setActiveCheckpoint({
      sessionId: 'stale-1',
      techniqueId: gentleTechnique.id,
      techniqueSlug: gentleTechnique.slug,
      techniqueVersion: gentleTechnique.version,
      techniqueNameSnapshot: gentleTechnique.name,
      plannedDurationSeconds: 180,
      startedAt: new Date(nowMs).toISOString(),
      timezoneAtStart: 'UTC',
      localDayKey: '2023-11-14',
    });

    nowMs += 45_000;
    const interrupted = await reconcileInterruptedSessionCheckpoint(
      repos.sessions,
      { nowMs: () => nowMs }
    );

    expect(interrupted?.id).toBe('stale-1');
    expect(interrupted?.status).toBe('interrupted');
    expect((await repos.sessions.getActiveCheckpoint()).data).toBeNull();
    expect((await repos.sessions.getCompletedSessions()).data).toHaveLength(0);
  });
});
