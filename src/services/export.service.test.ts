import {
  EXPORT_SCHEMA_VERSION,
  buildLocalDataExportPayload,
  clearAllLocalData,
} from '@/services/export.service';
import {
  STORAGE_KEYS,
  createAppStorageRepositories,
  createInMemoryStorage,
} from '@/storage';
import { useFavoritesStore } from '@/stores/favorites.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePreferencesStore } from '@/stores/preferences.store';

describe('export.service', () => {
  const fixedNow = () => '2026-12-15T12:00:00.000Z';

  it('builds a portable JSON export payload without ephemeral notificationId or bundled catalogue', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);

    await repos.preferences.update({ defaultDurationMinutes: 5 });
    await repos.favorites.add('technique-four-seven-eight-v1');
    await repos.onboarding.markCompleted('1.0.0');
    await repos.reminders.update({
      enabled: true,
      notificationId: 'ephemeral-os-id',
    });

    const payload = await buildLocalDataExportPayload(repos, fixedNow);
    expect(payload.schemaVersion).toBe(EXPORT_SCHEMA_VERSION);
    expect(payload.exportedAt).toBe('2026-12-15T12:00:00.000Z');
    expect(payload.preferences.defaultDurationMinutes).toBe(5);
    expect(payload.favoriteTechniqueIds).toEqual([
      'technique-four-seven-eight-v1',
    ]);
    expect(payload.onboarding.completed).toBe(true);
    expect(payload.reminderSettings).not.toHaveProperty('notificationId');
    expect(payload).not.toHaveProperty('techniques');
  });

  it('clearAllLocalData cancels reminders, removes only app-owned keys, and resets stores', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.PREFERENCES]: JSON.stringify({ soundEnabled: true }),
      [STORAGE_KEYS.FAVORITES]: JSON.stringify(['technique-gentle-paced-v1']),
      'unrelated-key': 'preserve-me',
    });

    const cancelReminders = jest.fn().mockResolvedValue(undefined);
    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        defaultDurationMinutes: 10,
      },
    });
    useFavoritesStore.setState({ favoriteIds: ['technique-gentle-paced-v1'] });
    useOnboardingStore.setState({
      onboarding: { completed: true, safetyNoticeVersion: '1.0.0' },
    });

    const result = await clearAllLocalData({ storage, cancelReminders });
    expect(result.ok).toBe(true);
    expect(cancelReminders).toHaveBeenCalledTimes(1);
    expect(await storage.getItem(STORAGE_KEYS.PREFERENCES)).toBeNull();
    expect(await storage.getItem(STORAGE_KEYS.FAVORITES)).toBeNull();
    expect(await storage.getItem('unrelated-key')).toBe('preserve-me');

    expect(useFavoritesStore.getState().favoriteIds).toEqual([]);
    expect(useOnboardingStore.getState().onboarding.completed).toBe(false);
    expect(
      usePreferencesStore.getState().preferences.defaultDurationMinutes
    ).toBe(3);
  });
});
