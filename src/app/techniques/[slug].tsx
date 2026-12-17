import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { EmptyStateView, ErrorStateView } from '@/components/common/StateViews';
import { TechniqueDetailView } from '@/features/technique-details/TechniqueDetailView';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import { useFavoritesStore } from '@/stores/favorites.store';
import { usePreferencesStore } from '@/stores/preferences.store';

export default function TechniqueDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();

  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const defaultDurationMinutes = usePreferencesStore(
    (s) => s.preferences.defaultDurationMinutes
  );

  const loadError = techniqueCatalogService.getLoadError();
  const technique = slug
    ? techniqueCatalogService.getTechniqueBySlug(slug)
    : undefined;

  if (loadError) {
    return (
      <ScreenContainer>
        <ErrorStateView title="Catalogue unavailable" message={loadError} />
      </ScreenContainer>
    );
  }

  if (!technique) {
    return (
      <ScreenContainer>
        <EmptyStateView
          title="Technique not found"
          description="We could not find that breathing technique in the local catalogue."
          actionLabel="Browse all techniques"
          onAction={() => router.replace('/(tabs)/explore')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <TechniqueDetailView
        technique={technique}
        isFavorite={favoriteIds.includes(technique.id)}
        defaultDurationMinutes={defaultDurationMinutes}
        onToggleFavorite={(id) => void toggleFavorite(id)}
        onStartSession={(selectedTechnique, minutes) =>
          router.push({
            pathname: '/session/[slug]',
            params: { slug: selectedTechnique.slug, minutes: String(minutes) },
          })
        }
      />
    </ScreenContainer>
  );
}
