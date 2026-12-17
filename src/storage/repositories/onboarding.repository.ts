import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { type OnboardingState, onboardingStateSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export const CURRENT_SAFETY_NOTICE_VERSION = '1.0.0';

export function createDefaultOnboardingState(): OnboardingState {
  return {
    completed: false,
  };
}

export interface OnboardingRepository {
  get: () => Promise<StorageReadResult<OnboardingState>>;
  set: (state: OnboardingState) => Promise<StorageWriteResult>;
  markCompleted: (
    safetyNoticeVersion?: string
  ) => Promise<StorageReadResult<OnboardingState>>;
  clear: () => Promise<StorageWriteResult>;
}

export function createOnboardingRepository(
  storage: KeyValueStorage = asyncStorageAdapter,
  now: () => string = () => new Date().toISOString()
): OnboardingRepository {
  const get = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.ONBOARDING,
      onboardingStateSchema,
      createDefaultOnboardingState
    );

  const set = (state: OnboardingState) =>
    writeJsonStorageItem(storage, STORAGE_KEYS.ONBOARDING, state);

  const markCompleted = async (
    safetyNoticeVersion: string = CURRENT_SAFETY_NOTICE_VERSION
  ): Promise<StorageReadResult<OnboardingState>> => {
    const next: OnboardingState = {
      completed: true,
      completedAt: now(),
      safetyNoticeVersion,
    };
    const writeResult = await set(next);
    if (!writeResult.ok) {
      return {
        ok: false,
        data: createDefaultOnboardingState(),
        error: writeResult.error,
      };
    }
    return { ok: true, data: next };
  };

  const clear = () => removeStorageItem(storage, STORAGE_KEYS.ONBOARDING);

  return { get, set, markCompleted, clear };
}
