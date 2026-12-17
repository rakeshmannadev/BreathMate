import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { type ReminderSettings, reminderSettingsSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export function createDefaultReminderSettings(nowIso: string): ReminderSettings {
  return {
    enabled: false,
    localTime: '20:00',
    weekdays: [1, 2, 3, 4, 5],
    updatedAt: nowIso,
  };
}

export type ReminderSettingsUpdate = Partial<
  Omit<ReminderSettings, 'updatedAt'>
>;

export interface RemindersRepository {
  get: () => Promise<StorageReadResult<ReminderSettings>>;
  set: (settings: ReminderSettings) => Promise<StorageWriteResult>;
  update: (
    patch: ReminderSettingsUpdate
  ) => Promise<StorageReadResult<ReminderSettings>>;
  clear: () => Promise<StorageWriteResult>;
}

export function createRemindersRepository(
  storage: KeyValueStorage = asyncStorageAdapter,
  now: () => string = () => new Date().toISOString()
): RemindersRepository {
  const get = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.REMINDER_SETTINGS,
      reminderSettingsSchema,
      () => createDefaultReminderSettings(now())
    );

  const set = (settings: ReminderSettings) =>
    writeJsonStorageItem(storage, STORAGE_KEYS.REMINDER_SETTINGS, settings);

  const update = async (
    patch: ReminderSettingsUpdate
  ): Promise<StorageReadResult<ReminderSettings>> => {
    const current = await get();
    if (!current.ok) {
      return current;
    }

    const next: ReminderSettings = {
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

  const clear = () =>
    removeStorageItem(storage, STORAGE_KEYS.REMINDER_SETTINGS);

  return { get, set, update, clear };
}
