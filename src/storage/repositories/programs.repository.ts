import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { type ProgramProgressMap, programProgressMapSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export interface ProgramsRepository {
  getProgress: () => Promise<StorageReadResult<ProgramProgressMap>>;
  markDayCompleted: (
    programId: string,
    day: number
  ) => Promise<StorageReadResult<ProgramProgressMap>>;
  resetProgram: (programId: string) => Promise<StorageWriteResult>;
}

export function createProgramsRepository(
  storage: KeyValueStorage = asyncStorageAdapter
): ProgramsRepository {
  const getProgress = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.PROGRAMS,
      programProgressMapSchema,
      (): ProgramProgressMap => ({})
    );

  const markDayCompleted = async (
    programId: string,
    day: number
  ): Promise<StorageReadResult<ProgramProgressMap>> => {
    const current = await getProgress();
    if (!current.ok) return current;

    const existingDays = current.data[programId] ?? [];
    if (existingDays.includes(day)) {
      return { ok: true, data: current.data };
    }

    const next: ProgramProgressMap = {
      ...current.data,
      [programId]: [...existingDays, day].sort((a, b) => a - b),
    };
    const writeRes = await writeJsonStorageItem(
      storage,
      STORAGE_KEYS.PROGRAMS,
      next
    );
    if (!writeRes.ok) {
      return { ok: false, data: current.data, error: writeRes.error };
    }
    return { ok: true, data: next };
  };

  const resetProgram = async (programId: string): Promise<StorageWriteResult> => {
    const current = await getProgress();
    if (!current.ok) {
      return { ok: false, error: current.error };
    }
    const next: ProgramProgressMap = { ...current.data };
    delete next[programId];
    return writeJsonStorageItem(storage, STORAGE_KEYS.PROGRAMS, next);
  };

  return {
    getProgress,
    markDayCompleted,
    resetProgram,
  };
}
