import { Share } from 'react-native';

import {
  type AppPreferences,
  type AppStorageRepositories,
  type BreathingSessionRecord,
  type KeyValueStorage,
  type OnboardingState,
  type ReminderSettings,
  asyncStorageAdapter,
  clearAllAppOwnedStorage,
  storageRepositories,
} from '@/storage';
import { useFavoritesStore } from '@/stores/favorites.store';
import { useHistoryStore } from '@/stores/history.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useSessionStore } from '@/stores/session.store';

import { cancelAllAppReminders } from './reminder.service';

export const EXPORT_SCHEMA_VERSION = 1;

export interface LocalDataExportPayload {
  schemaVersion: number;
  exportedAt: string;
  preferences: AppPreferences;
  favoriteTechniqueIds: string[];
  onboarding: OnboardingState;
  reminderSettings: Omit<ReminderSettings, 'notificationId'>;
  sessions: BreathingSessionRecord[];
}

export async function buildLocalDataExportPayload(
  repos: AppStorageRepositories = storageRepositories,
  now: () => string = () => new Date().toISOString()
): Promise<LocalDataExportPayload> {
  const [prefsRes, favsRes, onboardingRes, sessionsRes, remindersRes] =
    await Promise.all([
      repos.preferences.get(),
      repos.favorites.get(),
      repos.onboarding.get(),
      repos.sessions.getSessions(),
      repos.reminders.get(),
    ]);

  const { notificationId: _omitted, ...portableReminderSettings } =
    remindersRes.data;

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: now(),
    preferences: prefsRes.data,
    favoriteTechniqueIds: favsRes.data,
    onboarding: onboardingRes.data,
    reminderSettings: portableReminderSettings,
    sessions: sessionsRes.data,
  };
}

export interface ExportDataResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
}

export async function exportLocalData(
  repos: AppStorageRepositories = storageRepositories,
  shareFn: (content: { message: string; title?: string }) => Promise<{
    action: string;
  }> = (content) => Share.share(content)
): Promise<ExportDataResult> {
  try {
    const payload = await buildLocalDataExportPayload(repos);
    const json = JSON.stringify(payload, null, 2);
    const result = await shareFn({
      title: 'Keep Breathing — Local Data Export',
      message: json,
    });
    if (result.action === Share.dismissedAction) {
      return { ok: false, cancelled: true };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to export local app data.',
    };
  }
}

export interface ClearDataResult {
  ok: boolean;
  error?: string;
}

export async function clearAllLocalData(
  deps: {
    storage?: KeyValueStorage;
    cancelReminders?: () => Promise<void>;
  } = {}
): Promise<ClearDataResult> {
  const storage = deps.storage ?? asyncStorageAdapter;
  const cancelReminders =
    deps.cancelReminders ?? (() => cancelAllAppReminders());

  await cancelReminders();

  const clearStorageResult = await clearAllAppOwnedStorage(storage);
  if (!clearStorageResult.ok) {
    return {
      ok: false,
      error:
        clearStorageResult.error ??
        'Failed to clear all local storage keys.',
    };
  }

  useSessionStore.getState().closeSession();
  usePreferencesStore.getState().resetInMemory();
  useFavoritesStore.getState().resetInMemory();
  useHistoryStore.getState().resetInMemory();
  useOnboardingStore.getState().resetInMemory();

  return { ok: true };
}
