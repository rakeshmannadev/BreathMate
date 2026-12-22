import { create } from 'zustand';

import {
  type BreathingSessionRecord,
  type SessionsRepository,
  storageRepositories,
} from '@/storage';

export interface HistoryStoreState {
  sessions: BreathingSessionRecord[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  hydrate: (repo?: SessionsRepository) => Promise<void>;
  prependRecord: (record: BreathingSessionRecord) => void;
  updateRecord: (record: BreathingSessionRecord) => void;
  deleteSession: (id: string, repo?: SessionsRepository) => Promise<boolean>;
  resetInMemory: () => void;
}

export const useHistoryStore = create<HistoryStoreState>((set, get) => ({
  sessions: [],
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async (repo = storageRepositories.sessions) => {
    set({ loading: true, error: null });
    const result = await repo.getSessions();
    set({
      sessions: result.data,
      hydrated: true,
      loading: false,
      error: result.ok
        ? null
        : (result.error ?? 'Failed to load session history'),
    });
  },

  prependRecord: (record: BreathingSessionRecord) => {
    const existing = get().sessions;
    if (existing.some((item) => item.id === record.id)) {
      return;
    }
    const next = [record, ...existing].sort((a, b) =>
      b.startedAt.localeCompare(a.startedAt)
    );
    set({ sessions: next });
  },

  updateRecord: (record: BreathingSessionRecord) => {
    const next = get().sessions.map((item) =>
      item.id === record.id ? record : item
    );
    set({ sessions: next });
  },

  deleteSession: async (id: string, repo = storageRepositories.sessions) => {
    const result = await repo.deleteSession(id);
    if (!result.ok) {
      set({ error: result.error ?? 'Failed to delete session record' });
      return false;
    }
    set({
      sessions: get().sessions.filter((item) => item.id !== id),
      error: null,
    });
    return true;
  },

  resetInMemory: () => {
    set({
      sessions: [],
      hydrated: false,
      loading: false,
      error: null,
    });
  },
}));
