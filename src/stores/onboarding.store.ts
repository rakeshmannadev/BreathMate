import { create } from 'zustand';

import {
  CURRENT_SAFETY_NOTICE_VERSION,
  type OnboardingCompletionInput,
  type OnboardingState,
  createDefaultOnboardingState,
  storageRepositories,
} from '@/storage';

export interface OnboardingStoreState {
  onboarding: OnboardingState;
  hydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  completeOnboarding: (
    optionsOrVersion?: string | OnboardingCompletionInput
  ) => Promise<boolean>;
  resetInMemory: () => void;
}

export const useOnboardingStore = create<OnboardingStoreState>((set) => ({
  onboarding: createDefaultOnboardingState(),
  hydrated: false,
  error: null,

  hydrate: async () => {
    const result = await storageRepositories.onboarding.get();
    set({
      onboarding: result.data,
      hydrated: true,
      error: result.ok ? null : (result.error ?? 'Failed to load onboarding'),
    });
  },

  completeOnboarding: async (
    optionsOrVersion = CURRENT_SAFETY_NOTICE_VERSION
  ) => {
    const result =
      await storageRepositories.onboarding.markCompleted(optionsOrVersion);
    if (!result.ok) {
      set({ error: result.error ?? 'Failed to save onboarding state' });
      return false;
    }
    set({ onboarding: result.data, error: null });
    return true;
  },

  resetInMemory: () => {
    set({
      onboarding: createDefaultOnboardingState(),
      hydrated: true,
      error: null,
    });
  },
}));
