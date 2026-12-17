import type { StorageMeta } from './models';

export const CURRENT_STORAGE_SCHEMA_VERSION = 1;

export function createInitialStorageMeta(nowIso: string): StorageMeta {
  return {
    schemaVersion: CURRENT_STORAGE_SCHEMA_VERSION,
    lastMigrationAt: nowIso,
  };
}
