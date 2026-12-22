import {
  type KeyValueStorage,
  type StorageWriteResult,
  asyncStorageAdapter,
} from './asyncStorageAdapter';
import {
  createFavoritesRepository,
  type FavoritesRepository,
} from './repositories/favorites.repository';
import {
  createOnboardingRepository,
  type OnboardingRepository,
} from './repositories/onboarding.repository';
import {
  createPreferencesRepository,
  type PreferencesRepository,
} from './repositories/preferences.repository';
import {
  createProgramsRepository,
  type ProgramsRepository,
} from './repositories/programs.repository';
import {
  createRemindersRepository,
  type RemindersRepository,
} from './repositories/reminders.repository';
import {
  createSessionsRepository,
  type SessionsRepository,
} from './repositories/sessions.repository';
import { APP_OWNED_STORAGE_KEYS } from './storageKeys';

export * from './asyncStorageAdapter';
export * from './migrations';
export * from './models';
export * from './repositories/favorites.repository';
export * from './repositories/onboarding.repository';
export * from './repositories/preferences.repository';
export * from './repositories/programs.repository';
export * from './repositories/reminders.repository';
export * from './repositories/sessions.repository';
export * from './storageKeys';
export * from './storageVersion';

export interface AppStorageRepositories {
  preferences: PreferencesRepository;
  favorites: FavoritesRepository;
  onboarding: OnboardingRepository;
  sessions: SessionsRepository;
  reminders: RemindersRepository;
  programs: ProgramsRepository;
}

export function createAppStorageRepositories(
  storage: KeyValueStorage = asyncStorageAdapter,
  now: () => string = () => new Date().toISOString()
): AppStorageRepositories {
  return {
    preferences: createPreferencesRepository(storage, now),
    favorites: createFavoritesRepository(storage),
    onboarding: createOnboardingRepository(storage, now),
    sessions: createSessionsRepository(storage),
    reminders: createRemindersRepository(storage, now),
    programs: createProgramsRepository(storage),
  };
}

export const storageRepositories: AppStorageRepositories =
  createAppStorageRepositories();

export async function clearAllAppOwnedStorage(
  storage: KeyValueStorage = asyncStorageAdapter
): Promise<StorageWriteResult> {
  try {
    if (storage.multiRemove) {
      await storage.multiRemove([...APP_OWNED_STORAGE_KEYS]);
    } else {
      await Promise.all(
        APP_OWNED_STORAGE_KEYS.map((key) => storage.removeItem(key))
      );
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Failed to clear local app storage: ${err.message}`
          : 'Failed to clear local app storage',
    };
  }
}
