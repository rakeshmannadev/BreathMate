import {
  type KeyValueStorage,
  type StorageReadResult,
  type StorageWriteResult,
  asyncStorageAdapter,
  readValidatedStorageItem,
  removeStorageItem,
  writeJsonStorageItem,
} from '../asyncStorageAdapter';
import { favoritesSchema } from '../models';
import { STORAGE_KEYS } from '../storageKeys';

export interface FavoritesRepository {
  get: () => Promise<StorageReadResult<string[]>>;
  set: (techniqueIds: readonly string[]) => Promise<StorageWriteResult>;
  add: (techniqueId: string) => Promise<StorageReadResult<string[]>>;
  remove: (techniqueId: string) => Promise<StorageReadResult<string[]>>;
  toggle: (techniqueId: string) => Promise<StorageReadResult<string[]>>;
  clear: () => Promise<StorageWriteResult>;
}

function dedupeIds(ids: readonly string[]): string[] {
  return Array.from(new Set(ids));
}

export function createFavoritesRepository(
  storage: KeyValueStorage = asyncStorageAdapter
): FavoritesRepository {
  const get = () =>
    readValidatedStorageItem(
      storage,
      STORAGE_KEYS.FAVORITES,
      favoritesSchema,
      () => []
    );

  const set = (techniqueIds: readonly string[]) =>
    writeJsonStorageItem(
      storage,
      STORAGE_KEYS.FAVORITES,
      dedupeIds(techniqueIds)
    );

  const add = async (
    techniqueId: string
  ): Promise<StorageReadResult<string[]>> => {
    const current = await get();
    if (!current.ok) return current;
    if (current.data.includes(techniqueId)) {
      return current;
    }

    const next = [...current.data, techniqueId];
    const writeResult = await set(next);
    if (!writeResult.ok) {
      return { ok: false, data: current.data, error: writeResult.error };
    }
    return { ok: true, data: next };
  };

  const remove = async (
    techniqueId: string
  ): Promise<StorageReadResult<string[]>> => {
    const current = await get();
    if (!current.ok) return current;
    if (!current.data.includes(techniqueId)) {
      return current;
    }

    const next = current.data.filter((id) => id !== techniqueId);
    const writeResult = await set(next);
    if (!writeResult.ok) {
      return { ok: false, data: current.data, error: writeResult.error };
    }
    return { ok: true, data: next };
  };

  const toggle = async (
    techniqueId: string
  ): Promise<StorageReadResult<string[]>> => {
    const current = await get();
    if (!current.ok) return current;
    return current.data.includes(techniqueId)
      ? remove(techniqueId)
      : add(techniqueId);
  };

  const clear = () => removeStorageItem(storage, STORAGE_KEYS.FAVORITES);

  return { get, set, add, remove, toggle, clear };
}
