import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import {
  type ActiveSessionCheckpoint,
  type BreathingSessionRecord,
  activeSessionCheckpointSchema,
  sessionHistorySchema,
} from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export interface GetSessionsQuery {
  limit?: number;
  before?: string; // ISO timestamp; returns sessions with startedAt < before
}

export interface SessionsRepository {
  addSession: (
    record: BreathingSessionRecord
  ) => Promise<StorageReadResult<BreathingSessionRecord[]>>;
  getSessions: (
    query?: GetSessionsQuery
  ) => Promise<StorageReadResult<BreathingSessionRecord[]>>;
  getSessionById: (
    id: string
  ) => Promise<StorageReadResult<BreathingSessionRecord | undefined>>;
  getCompletedSessions: () => Promise<
    StorageReadResult<BreathingSessionRecord[]>
  >;
  updateSession: (
    id: string,
    patch: Partial<Pick<BreathingSessionRecord, 'moodBefore' | 'moodAfter'>>
  ) => Promise<StorageReadResult<BreathingSessionRecord | undefined>>;
  deleteSession: (id: string) => Promise<StorageWriteResult>;
  clearSessionHistory: () => Promise<StorageWriteResult>;
  getActiveCheckpoint: () => Promise<
    StorageReadResult<ActiveSessionCheckpoint | null>
  >;
  setActiveCheckpoint: (
    checkpoint: ActiveSessionCheckpoint
  ) => Promise<StorageWriteResult>;
  clearActiveCheckpoint: () => Promise<StorageWriteResult>;
}

function sortNewestFirst(
  records: readonly BreathingSessionRecord[]
): BreathingSessionRecord[] {
  return [...records].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function createSessionsRepository(
  storage: KeyValueStorage = asyncStorageAdapter
): SessionsRepository {
  const readAll = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.SESSIONS,
      sessionHistorySchema,
      () => []
    );

  const addSession = async (
    record: BreathingSessionRecord
  ): Promise<StorageReadResult<BreathingSessionRecord[]>> => {
    const current = await readAll();
    if (!current.ok) return current;

    // Prevent duplicate writes for the same session ID.
    if (current.data.some((existing) => existing.id === record.id)) {
      return { ok: true, data: sortNewestFirst(current.data) };
    }

    const next = sortNewestFirst([record, ...current.data]);
    const writeResult = await writeJsonStorageItem(
      storage,
      STORAGE_KEYS.SESSIONS,
      next
    );
    if (!writeResult.ok) {
      return { ok: false, data: current.data, error: writeResult.error };
    }

    return { ok: true, data: next };
  };

  const getSessions = async (
    query: GetSessionsQuery = {}
  ): Promise<StorageReadResult<BreathingSessionRecord[]>> => {
    const current = await readAll();
    if (!current.ok) return current;

    let filtered = sortNewestFirst(current.data);
    if (query.before) {
      filtered = filtered.filter((record) => record.startedAt < query.before!);
    }
    if (typeof query.limit === 'number' && query.limit >= 0) {
      filtered = filtered.slice(0, query.limit);
    }

    return {
      ok: true,
      data: filtered,
      recoveredFromCorruptData: current.recoveredFromCorruptData,
    };
  };

  const getSessionById = async (
    id: string
  ): Promise<StorageReadResult<BreathingSessionRecord | undefined>> => {
    const current = await readAll();
    if (!current.ok) {
      return { ok: false, data: undefined, error: current.error };
    }
    return {
      ok: true,
      data: current.data.find((record) => record.id === id),
      recoveredFromCorruptData: current.recoveredFromCorruptData,
    };
  };

  const getCompletedSessions = async (): Promise<
    StorageReadResult<BreathingSessionRecord[]>
  > => {
    const current = await readAll();
    if (!current.ok) return current;

    return {
      ok: true,
      data: sortNewestFirst(
        current.data.filter((record) => record.status === 'completed')
      ),
      recoveredFromCorruptData: current.recoveredFromCorruptData,
    };
  };

  const updateSession = async (
    id: string,
    patch: Partial<Pick<BreathingSessionRecord, 'moodBefore' | 'moodAfter'>>
  ): Promise<StorageReadResult<BreathingSessionRecord | undefined>> => {
    const current = await readAll();
    if (!current.ok) {
      return { ok: false, data: undefined, error: current.error };
    }
    let updated: BreathingSessionRecord | undefined;
    const next = current.data.map((record) => {
      if (record.id !== id) return record;
      updated = { ...record, ...patch };
      return updated;
    });
    if (!updated) {
      return { ok: true, data: undefined };
    }
    const writeResult = await writeJsonStorageItem(
      storage,
      STORAGE_KEYS.SESSIONS,
      next
    );
    if (!writeResult.ok) {
      return { ok: false, data: undefined, error: writeResult.error };
    }
    return { ok: true, data: updated };
  };

  const deleteSession = async (id: string): Promise<StorageWriteResult> => {
    const current = await readAll();
    if (!current.ok) {
      return { ok: false, error: current.error };
    }
    const next = current.data.filter((record) => record.id !== id);
    return writeJsonStorageItem(storage, STORAGE_KEYS.SESSIONS, next);
  };

  const clearSessionHistory = () =>
    removeStorageItem(storage, STORAGE_KEYS.SESSIONS);

  const getActiveCheckpoint = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.ACTIVE_SESSION,
      activeSessionCheckpointSchema.nullable(),
      () => null
    );

  const setActiveCheckpoint = (checkpoint: ActiveSessionCheckpoint) =>
    writeJsonStorageItem(storage, STORAGE_KEYS.ACTIVE_SESSION, checkpoint);

  const clearActiveCheckpoint = () =>
    removeStorageItem(storage, STORAGE_KEYS.ACTIVE_SESSION);

  return {
    addSession,
    getSessions,
    getSessionById,
    getCompletedSessions,
    updateSession,
    deleteSession,
    clearSessionHistory,
    getActiveCheckpoint,
    setActiveCheckpoint,
    clearActiveCheckpoint,
  };
}
