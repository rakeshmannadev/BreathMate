import {
  type KeyValueStorage,
  writeJsonStorageItem,
} from './asyncStorageAdapter';
import { type StorageMeta, storageMetaSchema } from './models';
import { STORAGE_KEYS } from './storageKeys';
import {
  CURRENT_STORAGE_SCHEMA_VERSION,
  createInitialStorageMeta,
} from './storageVersion';

export interface MigrationStep {
  fromVersion: number;
  toVersion: number;
  migrate: (storage: KeyValueStorage) => Promise<void>;
}

export const DEFAULT_STORAGE_MIGRATIONS: readonly MigrationStep[] = [];

export interface MigrationRunResult {
  ok: boolean;
  fromVersion: number | null;
  toVersion: number;
  migrated: boolean;
  error?: string;
}

export interface RunMigrationsOptions {
  targetVersion?: number;
  migrations?: readonly MigrationStep[];
  now?: () => string;
}

export async function runStorageMigrations(
  storage: KeyValueStorage,
  options: RunMigrationsOptions = {}
): Promise<MigrationRunResult> {
  const targetVersion = options.targetVersion ?? CURRENT_STORAGE_SCHEMA_VERSION;
  const migrations = options.migrations ?? DEFAULT_STORAGE_MIGRATIONS;
  const nowIso = (options.now ?? (() => new Date().toISOString()))();

  let rawMeta: string | null;
  try {
    rawMeta = await storage.getItem(STORAGE_KEYS.STORAGE_META);
  } catch (err) {
    return {
      ok: false,
      fromVersion: null,
      toVersion: targetVersion,
      migrated: false,
      error:
        err instanceof Error
          ? `Failed to read storage metadata: ${err.message}`
          : 'Failed to read storage metadata',
    };
  }

  if (rawMeta === null) {
    const initialMeta = createInitialStorageMeta(nowIso);
    const writeResult = await writeJsonStorageItem(
      storage,
      STORAGE_KEYS.STORAGE_META,
      initialMeta
    );
    if (!writeResult.ok) {
      return {
        ok: false,
        fromVersion: null,
        toVersion: targetVersion,
        migrated: false,
        error: writeResult.error ?? 'Failed to initialize storage metadata',
      };
    }

    return {
      ok: true,
      fromVersion: null,
      toVersion: targetVersion,
      migrated: false,
    };
  }

  let parsedMetaJson: unknown;
  try {
    parsedMetaJson = JSON.parse(rawMeta);
  } catch {
    return {
      ok: false,
      fromVersion: null,
      toVersion: targetVersion,
      migrated: false,
      error: 'Storage metadata is corrupted; preserving existing data.',
    };
  }

  const parsedMeta = storageMetaSchema.safeParse(parsedMetaJson);
  if (!parsedMeta.success) {
    return {
      ok: false,
      fromVersion: null,
      toVersion: targetVersion,
      migrated: false,
      error: 'Storage metadata failed validation; preserving existing data.',
    };
  }

  const currentVersion = parsedMeta.data.schemaVersion;

  if (currentVersion === targetVersion) {
    return {
      ok: true,
      fromVersion: currentVersion,
      toVersion: targetVersion,
      migrated: false,
    };
  }

  if (currentVersion > targetVersion) {
    return {
      ok: false,
      fromVersion: currentVersion,
      toVersion: targetVersion,
      migrated: false,
      error: `Local storage version (${currentVersion}) is newer than supported version (${targetVersion}).`,
    };
  }

  let workingVersion = currentVersion;
  const orderedSteps = [...migrations].sort(
    (a, b) => a.fromVersion - b.fromVersion
  );

  try {
    while (workingVersion < targetVersion) {
      const nextStep = orderedSteps.find(
        (step) => step.fromVersion === workingVersion
      );
      if (!nextStep || nextStep.toVersion <= workingVersion) {
        return {
          ok: false,
          fromVersion: currentVersion,
          toVersion: targetVersion,
          migrated: false,
          error: `Missing migration path from storage version ${workingVersion} to ${targetVersion}.`,
        };
      }
      await nextStep.migrate(storage);
      workingVersion = nextStep.toVersion;
    }
  } catch (err) {
    return {
      ok: false,
      fromVersion: currentVersion,
      toVersion: targetVersion,
      migrated: false,
      error:
        err instanceof Error
          ? `Storage migration failed at version ${workingVersion}: ${err.message}`
          : `Storage migration failed at version ${workingVersion}`,
    };
  }

  const nextMeta: StorageMeta = {
    schemaVersion: workingVersion,
    lastMigrationAt: nowIso,
  };
  const metaWrite = await writeJsonStorageItem(
    storage,
    STORAGE_KEYS.STORAGE_META,
    nextMeta
  );
  if (!metaWrite.ok) {
    return {
      ok: false,
      fromVersion: currentVersion,
      toVersion: targetVersion,
      migrated: false,
      error: metaWrite.error ?? 'Failed to persist updated storage metadata',
    };
  }

  return {
    ok: true,
    fromVersion: currentVersion,
    toVersion: workingVersion,
    migrated: true,
  };
}
