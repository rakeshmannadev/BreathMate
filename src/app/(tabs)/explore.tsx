import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ExploreCatalogView } from '@/features/explore/ExploreCatalogView';
import { useFavoritesStore } from '@/stores/favorites.store';

export default function ExploreScreen() {
  const router = useRouter();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  return (
    <ScreenContainer>
      <ExploreCatalogView
        favoriteIds={favoriteIds}
        onToggleFavorite={(id) => void toggleFavorite(id)}
        onSelectTechnique={(technique) =>
          router.push({
            pathname: '/techniques/[slug]',
            params: { slug: technique.slug },
          })
        }
      />
    </ScreenContainer>
  );
}
