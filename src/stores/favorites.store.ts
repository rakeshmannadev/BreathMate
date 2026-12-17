import { create } from 'zustand';

import { storageRepositories } from '@/storage';

export interface FavoritesStoreState {
  favoriteIds: string[];
  hydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  toggleFavorite: (techniqueId: string) => Promise<boolean>;
  isFavorite: (techniqueId: string) => boolean;
  resetInMemory: () => void;
}

export const useFavoritesStore = create<FavoritesStoreState>((set, get) => ({
  favoriteIds: [],
  hydrated: false,
  error: null,

  hydrate: async () => {
    const result = await storageRepositories.favorites.get();
    set({
      favoriteIds: result.data,
      hydrated: true,
      error: result.ok ? null : (result.error ?? 'Failed to load favorites'),
    });
  },

  toggleFavorite: async (techniqueId: string) => {
    const result = await storageRepositories.favorites.toggle(techniqueId);
    if (!result.ok) {
      set({ error: result.error ?? 'Failed to update favorites' });
      return false;
    }
    set({ favoriteIds: result.data, error: null });
    return true;
  },

  isFavorite: (techniqueId: string) => get().favoriteIds.includes(techniqueId),

  resetInMemory: () => {
    set({ favoriteIds: [], hydrated: true, error: null });
  },
}));
