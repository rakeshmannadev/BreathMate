import { useCallback, useEffect, useState } from 'react';

import { reconcileRemindersOnStartup } from '@/services/reminder.service';
import { asyncStorageAdapter, runStorageMigrations } from '@/storage';
import { useFavoritesStore } from '@/stores/favorites.store';
import { useHistoryStore } from '@/stores/history.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useProgramsStore } from '@/stores/programs.store';
import { reconcileInterruptedSessionCheckpoint } from '@/stores/session.store';

export type BootstrapStatus = 'loading' | 'ready' | 'error';

export interface AppBootstrapState {
  status: BootstrapStatus;
  error: string | null;
  retry: () => void;
}

export function useAppBootstrap(): AppBootstrapState {
  const [status, setStatus] = useState<BootstrapStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const hydratePreferences = usePreferencesStore((s) => s.hydrate);
  const hydrateFavorites = useFavoritesStore((s) => s.hydrate);
  const hydrateOnboarding = useOnboardingStore((s) => s.hydrate);
  const hydratePrograms = useProgramsStore((s) => s.hydrate);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setStatus('loading');
      setError(null);

      const migrationResult = await runStorageMigrations(asyncStorageAdapter);
      if (cancelled) return;

      if (!migrationResult.ok) {
        setError(
          migrationResult.error ?? 'Unable to initialize local storage.'
        );
        setStatus('error');
        return;
      }

      await Promise.all([
        hydratePreferences(),
        hydrateFavorites(),
        hydrateOnboarding(),
        hydratePrograms(),
        reconcileInterruptedSessionCheckpoint(),
      ]);

      if (cancelled) return;
      setStatus('ready');
      void useHistoryStore.getState().hydrate();
      void reconcileRemindersOnStartup();
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [attempt, hydratePreferences, hydrateFavorites, hydrateOnboarding, hydratePrograms]);

  return { status, error, retry };
}
