import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { type MoodFeel, type OnboardingState, onboardingStateSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export const CURRENT_SAFETY_NOTICE_VERSION = '1.0.0';

export interface OnboardingCompletionInput {
  safetyNoticeVersion?: string;
  userName?: string;
  userAge?: number;
  initialMood?: MoodFeel;
}

export function createDefaultOnboardingState(): OnboardingState {
  return {
    completed: false,
  };
}

export interface OnboardingRepository {
  get: () => Promise<StorageReadResult<OnboardingState>>;
  set: (state: OnboardingState) => Promise<StorageWriteResult>;
  markCompleted: (
    optionsOrVersion?: string | OnboardingCompletionInput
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
    optionsOrVersion: string | OnboardingCompletionInput = CURRENT_SAFETY_NOTICE_VERSION
  ): Promise<StorageReadResult<OnboardingState>> => {
    const options: OnboardingCompletionInput =
      typeof optionsOrVersion === 'string'
        ? { safetyNoticeVersion: optionsOrVersion }
        : optionsOrVersion;

    const trimmedName = options.userName?.trim();
    const validAge =
      options.userAge !== undefined &&
      Number.isInteger(options.userAge) &&
      options.userAge >= 1 &&
      options.userAge <= 150
        ? options.userAge
        : undefined;

    const next: OnboardingState = {
      completed: true,
      completedAt: now(),
      safetyNoticeVersion:
        options.safetyNoticeVersion ?? CURRENT_SAFETY_NOTICE_VERSION,
      ...(trimmedName ? { userName: trimmedName } : {}),
      ...(validAge !== undefined ? { userAge: validAge } : {}),
      ...(options.initialMood ? { initialMood: options.initialMood } : {}),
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
