import { useRouter } from 'expo-router';
import { useState } from 'react';

import { getLocalDayInfo } from '@/domain/sessions/sessionRecord';
import { HomeView } from '@/features/home/HomeView';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import { useFavoritesStore } from '@/stores/favorites.store';
import { useHistoryStore } from '@/stores/history.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePreferencesStore } from '@/stores/preferences.store';

export default function HomeScreen() {
  const router = useRouter();
  const defaultDurationMinutes = usePreferencesStore(
    (s) => s.preferences.defaultDurationMinutes
  );
  const dailyGoalMinutes = usePreferencesStore(
    (s) => s.preferences.dailyGoalMinutes
  );
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const sessions = useHistoryStore((s) => s.sessions);
  const userName = useOnboardingStore((s) => s.onboarding.userName);
  const userAge = useOnboardingStore((s) => s.onboarding.userAge);
  const initialMood = useOnboardingStore((s) => s.onboarding.initialMood);

  const [todayKey] = useState(
    () => getLocalDayInfo(Date.now()).localDayKey
  );
  const [currentHour] = useState(() => new Date().getHours());

  const catalogError = techniqueCatalogService.getLoadError();
  const techniques = techniqueCatalogService.getAllTechniques();
  const favoriteTechniques = favoriteIds
    .map((id) => techniqueCatalogService.getTechniqueById(id))
    .filter((t): t is NonNullable<typeof t> => t !== undefined);

  return (
    <HomeView
      sessions={sessions}
      techniques={techniques}
      favoriteTechniques={favoriteTechniques}
      dailyGoalMinutes={dailyGoalMinutes}
      defaultDurationMinutes={defaultDurationMinutes}
      todayKey={todayKey}
      currentHour={currentHour}
      userName={userName}
      userAge={userAge}
      initialMood={initialMood}
      catalogError={catalogError}
      onStartSession={(slug, minutes, options) =>
        router.push({
          pathname: '/session/[slug]',
          params: {
            slug,
            minutes: String(minutes),
            ...(options?.moodBefore ? { moodBefore: options.moodBefore } : {}),
            ...(options?.quickStart ? { quickStart: '1' } : {}),
          },
        })
      }
      onOpenTechnique={(slug) =>
        router.push({
          pathname: '/techniques/[slug]',
          params: { slug },
        })
      }
      onToggleFavorite={(id) => void toggleFavorite(id)}
      onOpenProgress={() => router.push('/(tabs)/progress')}
      onOpenExplore={() => router.push('/(tabs)/explore')}
    />
  );
}
