import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { type AppPreferences, appPreferencesSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export function createDefaultPreferences(nowIso: string): AppPreferences {
  return {
    soundEnabled: true,
    voiceGuidanceEnabled: false,
    hapticsEnabled: true,
    defaultDurationMinutes: 3,
    dailyGoalMinutes: 5,
    theme: 'system',
    ambientSoundscape: 'rain',
    audioMixMode: 'balanced',
    updatedAt: nowIso,
  };
}

export type PreferencesUpdate = Partial<Omit<AppPreferences, 'updatedAt'>>;

export interface PreferencesRepository {
  get: () => Promise<StorageReadResult<AppPreferences>>;
  set: (preferences: AppPreferences) => Promise<StorageWriteResult>;
  update: (patch: PreferencesUpdate) => Promise<StorageReadResult<AppPreferences>>;
  clear: () => Promise<StorageWriteResult>;
}

export function createPreferencesRepository(
  storage: KeyValueStorage = asyncStorageAdapter,
  now: () => string = () => new Date().toISOString()
): PreferencesRepository {
  const get = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.PREFERENCES,
      appPreferencesSchema,
      () => createDefaultPreferences(now())
    );

  const set = (preferences: AppPreferences) =>
    writeJsonStorageItem(storage, STORAGE_KEYS.PREFERENCES, preferences);

  const update = async (
    patch: PreferencesUpdate
  ): Promise<StorageReadResult<AppPreferences>> => {
    const current = await get();
    if (!current.ok) {
      return current;
    }

    const next: AppPreferences = {
      ...current.data,
      ...patch,
      updatedAt: now(),
    };
    const writeResult = await set(next);
    if (!writeResult.ok) {
      return {
        ok: false,
        data: current.data,
        error: writeResult.error,
      };
    }
    return {
      ok: true,
      data: next,
      recoveredFromCorruptData: current.recoveredFromCorruptData,
    };
  };

  const clear = () => removeStorageItem(storage, STORAGE_KEYS.PREFERENCES);

  return { get, set, update, clear };
}
