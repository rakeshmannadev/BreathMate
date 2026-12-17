import { create } from 'zustand';

import {
  type AppPreferences,
  type PreferencesUpdate,
  createDefaultPreferences,
  storageRepositories,
} from '@/storage';

export interface PreferencesStoreState {
  preferences: AppPreferences;
  hydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  updatePreferences: (patch: PreferencesUpdate) => Promise<boolean>;
  resetInMemory: () => void;
}

export const usePreferencesStore = create<PreferencesStoreState>((set) => ({
  preferences: createDefaultPreferences(new Date().toISOString()),
  hydrated: false,
  error: null,

  hydrate: async () => {
    const result = await storageRepositories.preferences.get();
    set({
      preferences: result.data,
      hydrated: true,
      error: result.ok ? null : (result.error ?? 'Failed to load preferences'),
    });
  },

  updatePreferences: async (patch: PreferencesUpdate) => {
    const result = await storageRepositories.preferences.update(patch);
    if (!result.ok) {
      set({ error: result.error ?? 'Failed to save preferences' });
      return false;
    }
    set({ preferences: result.data, error: null });
    return true;
  },

  resetInMemory: () => {
    set({
      preferences: createDefaultPreferences(new Date().toISOString()),
      hydrated: true,
      error: null,
    });
  },
}));
