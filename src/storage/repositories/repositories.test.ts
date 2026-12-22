import {
  type BreathingSessionRecord,
  STORAGE_KEYS,
  clearAllAppOwnedStorage,
  createAppStorageRepositories,
  createInMemoryStorage,
} from '@/storage';

const fixedNow = () => '2026-12-15T12:00:00.000Z';

function makeSession(
  overrides: Partial<BreathingSessionRecord> = {}
): BreathingSessionRecord {
  return {
    id: 'session-1',
    techniqueId: 'technique-gentle-paced-v1',
    techniqueSlug: 'gentle-paced-breathing',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Gentle Paced Breathing',
    status: 'completed',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 184,
    completedCycles: 23,
    startedAt: '2026-12-15T11:55:00.000Z',
    endedAt: '2026-12-15T11:58:04.000Z',
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey: '2026-12-15',
    ...overrides,
  };
}

describe('storage repositories', () => {
  it('returns safe defaults when storage is empty and persists updates', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);

    const prefs = await repos.preferences.get();
    expect(prefs.ok).toBe(true);
    expect(prefs.data.defaultDurationMinutes).toBe(3);
    expect(prefs.data.soundEnabled).toBe(true);
    expect(prefs.data.ambientSoundscape).toBe('rain');
    expect(prefs.data.audioMixMode).toBe('balanced');

    const updatedPrefs = await repos.preferences.update({
      soundEnabled: false,
      defaultDurationMinutes: 5,
    });
    expect(updatedPrefs.ok).toBe(true);
    expect(updatedPrefs.data.soundEnabled).toBe(false);
    expect(updatedPrefs.data.defaultDurationMinutes).toBe(5);

    const reloadedPrefs = await repos.preferences.get();
    expect(reloadedPrefs.data.soundEnabled).toBe(false);
  });

  it('manages favorites without duplicates and supports toggle', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);

    expect((await repos.favorites.get()).data).toEqual([]);
    await repos.favorites.add('technique-gentle-paced-v1');
    await repos.favorites.add('technique-gentle-paced-v1');
    expect((await repos.favorites.get()).data).toEqual([
      'technique-gentle-paced-v1',
    ]);

    await repos.favorites.toggle('technique-four-seven-eight-v1');
    expect((await repos.favorites.get()).data).toEqual([
      'technique-gentle-paced-v1',
      'technique-four-seven-eight-v1',
    ]);

    await repos.favorites.toggle('technique-gentle-paced-v1');
    expect((await repos.favorites.get()).data).toEqual([
      'technique-four-seven-eight-v1',
    ]);
  });

  it('persists onboarding and reminder settings', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);

    expect((await repos.onboarding.get()).data.completed).toBe(false);
    const completed = await repos.onboarding.markCompleted('1.0.0');
    expect(completed.ok).toBe(true);
    expect(completed.data.completed).toBe(true);
    expect(completed.data.safetyNoticeVersion).toBe('1.0.0');

    const reminders = await repos.reminders.update({
      enabled: true,
      localTime: '08:30',
      weekdays: [1, 3, 5],
    });
    expect(reminders.ok).toBe(true);
    expect(reminders.data.enabled).toBe(true);
    expect(reminders.data.localTime).toBe('08:30');
  });

  it('stores, queries, filters, and deletes session history without duplicate IDs', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);

    const s1 = makeSession({
      id: 's1',
      startedAt: '2026-12-14T10:00:00.000Z',
      localDayKey: '2026-12-14',
    });
    const s2 = makeSession({
      id: 's2',
      status: 'ended-early',
      startedAt: '2026-12-15T09:00:00.000Z',
    });
    const s3 = makeSession({
      id: 's3',
      startedAt: '2026-12-15T11:00:00.000Z',
    });

    await repos.sessions.addSession(s1);
    await repos.sessions.addSession(s2);
    await repos.sessions.addSession(s3);
    // Duplicate ID write is ignored
    await repos.sessions.addSession(s3);

    const all = await repos.sessions.getSessions();
    expect(all.data.map((s) => s.id)).toEqual(['s3', 's2', 's1']);

    const paged = await repos.sessions.getSessions({
      before: '2026-12-15T11:00:00.000Z',
      limit: 1,
    });
    expect(paged.data.map((s) => s.id)).toEqual(['s2']);

    const completed = await repos.sessions.getCompletedSessions();
    expect(completed.data.map((s) => s.id)).toEqual(['s3', 's1']);

    const byId = await repos.sessions.getSessionById('s2');
    expect(byId.data?.status).toBe('ended-early');

    await repos.sessions.deleteSession('s2');
    expect((await repos.sessions.getSessions()).data.map((s) => s.id)).toEqual([
      's3',
      's1',
    ]);
  });

  it('recovers from corrupt JSON on one key without wiping other keys', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.PREFERENCES]: '{corrupt-json',
      [STORAGE_KEYS.FAVORITES]: JSON.stringify(['technique-four-seven-eight-v1']),
    });
    const repos = createAppStorageRepositories(storage, fixedNow);

    const prefs = await repos.preferences.get();
    expect(prefs.ok).toBe(true);
    expect(prefs.recoveredFromCorruptData).toBe(true);
    expect(prefs.data.defaultDurationMinutes).toBe(3);

    // Corrupt value backed up
    expect(
      await storage.getItem(`${STORAGE_KEYS.PREFERENCES}:corrupt-backup`)
    ).toBe('{corrupt-json');

    // Other keys remain intact
    expect((await repos.favorites.get()).data).toEqual([
      'technique-four-seven-eight-v1',
    ]);
  });

  it('handles storage read/write exceptions gracefully', async () => {
    const failingStorage = {
      getItem: async () => {
        throw new Error('read failure');
      },
      setItem: async () => {
        throw new Error('write failure');
      },
      removeItem: async () => {
        throw new Error('remove failure');
      },
    };
    const repos = createAppStorageRepositories(failingStorage, fixedNow);

    const readResult = await repos.preferences.get();
    expect(readResult.ok).toBe(false);
    expect(readResult.error).toContain('Failed to read local storage');
    expect(readResult.data.defaultDurationMinutes).toBe(3);

    const writeResult = await repos.favorites.set(['a']);
    expect(writeResult.ok).toBe(false);
    expect(writeResult.error).toContain('Failed to save local storage');
  });

  it('clearAllAppOwnedStorage removes only app-owned keys', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.PREFERENCES]: JSON.stringify({ soundEnabled: true }),
      [STORAGE_KEYS.FAVORITES]: JSON.stringify(['a']),
      'unrelated-third-party-key': 'keep-me',
    });

    const result = await clearAllAppOwnedStorage(storage);
    expect(result.ok).toBe(true);
    expect(await storage.getItem(STORAGE_KEYS.PREFERENCES)).toBeNull();
    expect(await storage.getItem(STORAGE_KEYS.FAVORITES)).toBeNull();
    expect(await storage.getItem('unrelated-third-party-key')).toBe('keep-me');
  });
});
