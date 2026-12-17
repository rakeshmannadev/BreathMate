import AsyncStorage from '@react-native-async-storage/async-storage';
import type { z } from 'zod';

export interface KeyValueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  multiRemove?: (keys: string[]) => Promise<void>;
}

export const asyncStorageAdapter: KeyValueStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
  multiRemove: (keys: string[]) => AsyncStorage.multiRemove(keys),
};

export function createInMemoryStorage(
  initialData: Record<string, string> = {}
): KeyValueStorage & { snapshot: () => Record<string, string> } {
  const store = new Map<string, string>(Object.entries(initialData));

  return {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: async (key: string) => {
      store.delete(key);
    },
    multiRemove: async (keys: string[]) => {
      for (const key of keys) {
        store.delete(key);
      }
    },
    snapshot: () => Object.fromEntries(store.entries()),
  };
}

export interface StorageReadResult<T> {
  ok: boolean;
  data: T;
  error?: string;
  recoveredFromCorruptData?: boolean;
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
}

function logStorageDevDiagnostic(message: string): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[storage] ${message}`);
  }
}

export async function readValidatedStorageItem<T>(
  storage: KeyValueStorage,
  key: string,
  schema: z.ZodType<T>,
  getDefault: () => T
): Promise<StorageReadResult<T>> {
  let raw: string | null;
  try {
    raw = await storage.getItem(key);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown storage read error';
    logStorageDevDiagnostic(`Failed to read key "${key}": ${message}`);
    return {
      ok: false,
      data: getDefault(),
      error: `Failed to read local storage for ${key}`,
    };
  }

  if (raw === null) {
    return { ok: true, data: getDefault() };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    await backupAndResetCorruptKey(storage, key, raw, getDefault);
    logStorageDevDiagnostic(`Corrupt JSON detected at key "${key}"; reset to default.`);
    return {
      ok: true,
      data: getDefault(),
      recoveredFromCorruptData: true,
    };
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    await backupAndResetCorruptKey(storage, key, raw, getDefault);
    logStorageDevDiagnostic(
      `Schema validation failed at key "${key}"; reset to default.`
    );
    return {
      ok: true,
      data: getDefault(),
      recoveredFromCorruptData: true,
    };
  }

  return { ok: true, data: validated.data };
}

async function backupAndResetCorruptKey<T>(
  storage: KeyValueStorage,
  key: string,
  rawValue: string,
  getDefault: () => T
): Promise<void> {
  try {
    await storage.setItem(`${key}:corrupt-backup`, rawValue);
    await storage.setItem(key, JSON.stringify(getDefault()));
  } catch {
    // Best-effort backup/reset; never throw from recovery path.
  }
}

export async function writeJsonStorageItem<T>(
  storage: KeyValueStorage,
  key: string,
  value: T
): Promise<StorageWriteResult> {
  try {
    await storage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown storage write error';
    logStorageDevDiagnostic(`Failed to write key "${key}": ${message}`);
    return {
      ok: false,
      error: `Failed to save local storage for ${key}`,
    };
  }
}

export async function removeStorageItem(
  storage: KeyValueStorage,
  key: string
): Promise<StorageWriteResult> {
  try {
    await storage.removeItem(key);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown storage remove error';
    logStorageDevDiagnostic(`Failed to remove key "${key}": ${message}`);
    return {
      ok: false,
      error: `Failed to clear local storage for ${key}`,
    };
  }
}
