import { create } from 'zustand';

import {
  type ProgramProgressMap,
  type ProgramsRepository,
  storageRepositories,
} from '@/storage';

export interface ProgramsStoreState {
  progress: ProgramProgressMap;
  hydrated: boolean;
  hydrate: (repo?: ProgramsRepository) => Promise<void>;
  markDayCompleted: (
    programId: string,
    day: number,
    repo?: ProgramsRepository
  ) => Promise<void>;
  resetProgram: (
    programId: string,
    repo?: ProgramsRepository
  ) => Promise<void>;
}

export const useProgramsStore = create<ProgramsStoreState>((set) => ({
  progress: {},
  hydrated: false,

  hydrate: async (repo = storageRepositories.programs) => {
    const result = await repo.getProgress();
    set({
      progress: result.data,
      hydrated: true,
    });
  },

  markDayCompleted: async (
    programId: string,
    day: number,
    repo = storageRepositories.programs
  ) => {
    const result = await repo.markDayCompleted(programId, day);
    if (result.ok) {
      set({ progress: result.data });
    }
  },

  resetProgram: async (
    programId: string,
    repo = storageRepositories.programs
  ) => {
    const result = await repo.resetProgram(programId);
    if (result.ok) {
      set((state) => {
        const next = { ...state.progress };
        delete next[programId];
        return { progress: next };
      });
    }
  },
}));
