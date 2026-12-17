import { createInMemoryStorage } from '@/storage/asyncStorageAdapter';
import {
  type MigrationStep,
  runStorageMigrations,
} from '@/storage/migrations';
import { STORAGE_KEYS } from '@/storage/storageKeys';
import { CURRENT_STORAGE_SCHEMA_VERSION } from '@/storage/storageVersion';

describe('runStorageMigrations', () => {
  const fixedNow = () => '2026-12-15T10:00:00.000Z';

  it('initializes schema metadata on fresh install without overwriting existing keys', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.PREFERENCES]: JSON.stringify({ soundEnabled: true }),
    });

    const result = await runStorageMigrations(storage, { now: fixedNow });
    expect(result).toEqual({
      ok: true,
      fromVersion: null,
      toVersion: CURRENT_STORAGE_SCHEMA_VERSION,
      migrated: false,
    });

    const metaRaw = await storage.getItem(STORAGE_KEYS.STORAGE_META);
    expect(JSON.parse(metaRaw!)).toEqual({
      schemaVersion: CURRENT_STORAGE_SCHEMA_VERSION,
      lastMigrationAt: '2026-12-15T10:00:00.000Z',
    });

    expect(await storage.getItem(STORAGE_KEYS.PREFERENCES)).toBe(
      JSON.stringify({ soundEnabled: true })
    );
  });

  it('is a no-op when schemaVersion matches targetVersion', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.STORAGE_META]: JSON.stringify({
        schemaVersion: 1,
        lastMigrationAt: '2026-12-14T00:00:00.000Z',
      }),
    });

    const result = await runStorageMigrations(storage, {
      targetVersion: 1,
      now: fixedNow,
    });
    expect(result).toEqual({
      ok: true,
      fromVersion: 1,
      toVersion: 1,
      migrated: false,
    });
  });

  it('runs ordered deterministic migrations and persists new schemaVersion', async () => {
    const order: string[] = [];
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.STORAGE_META]: JSON.stringify({
        schemaVersion: 1,
        lastMigrationAt: '2026-12-14T00:00:00.000Z',
      }),
      'custom:key': 'v1',
    });

    const migrations: MigrationStep[] = [
      {
        fromVersion: 2,
        toVersion: 3,
        migrate: async (s) => {
          order.push('2->3');
          const prev = await s.getItem('custom:key');
          await s.setItem('custom:key', `${prev}->v3`);
        },
      },
      {
        fromVersion: 1,
        toVersion: 2,
        migrate: async (s) => {
          order.push('1->2');
          const prev = await s.getItem('custom:key');
          await s.setItem('custom:key', `${prev}->v2`);
        },
      },
    ];

    const result = await runStorageMigrations(storage, {
      targetVersion: 3,
      migrations,
      now: fixedNow,
    });

    expect(result).toEqual({
      ok: true,
      fromVersion: 1,
      toVersion: 3,
      migrated: true,
    });
    expect(order).toEqual(['1->2', '2->3']);
    expect(await storage.getItem('custom:key')).toBe('v1->v2->v3');
    expect(
      JSON.parse((await storage.getItem(STORAGE_KEYS.STORAGE_META))!)
    ).toEqual({
      schemaVersion: 3,
      lastMigrationAt: '2026-12-15T10:00:00.000Z',
    });
  });

  it('preserves prior data and does not bump version if a migration throws', async () => {
    const storage = createInMemoryStorage({
      [STORAGE_KEYS.STORAGE_META]: JSON.stringify({
        schemaVersion: 1,
        lastMigrationAt: '2026-12-14T00:00:00.000Z',
      }),
      [STORAGE_KEYS.FAVORITES]: JSON.stringify(['technique-gentle-paced-v1']),
    });

    const result = await runStorageMigrations(storage, {
      targetVersion: 2,
      migrations: [
        {
          fromVersion: 1,
          toVersion: 2,
          migrate: async () => {
            throw new Error('disk full');
          },
        },
      ],
      now: fixedNow,
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain('disk full');
    expect(
      JSON.parse((await storage.getItem(STORAGE_KEYS.STORAGE_META))!).schemaVersion
    ).toBe(1);
    expect(
      JSON.parse((await storage.getItem(STORAGE_KEYS.FAVORITES))!)
    ).toEqual(['technique-gentle-paced-v1']);
  });

  it('returns recoverable error on corrupt metadata or newer schema version without wiping data', async () => {
    const corruptStorage = createInMemoryStorage({
      [STORAGE_KEYS.STORAGE_META]: '{bad-json',
      [STORAGE_KEYS.FAVORITES]: JSON.stringify(['a']),
    });
    const corruptResult = await runStorageMigrations(corruptStorage);
    expect(corruptResult.ok).toBe(false);
    expect(corruptResult.error).toContain('corrupted');
    expect(await corruptStorage.getItem(STORAGE_KEYS.FAVORITES)).toBe(
      JSON.stringify(['a'])
    );

    const futureStorage = createInMemoryStorage({
      [STORAGE_KEYS.STORAGE_META]: JSON.stringify({
        schemaVersion: 99,
        lastMigrationAt: '2026-12-14T00:00:00.000Z',
      }),
    });
    const futureResult = await runStorageMigrations(futureStorage);
    expect(futureResult.ok).toBe(false);
    expect(futureResult.error).toContain('newer than supported');
  });
});
