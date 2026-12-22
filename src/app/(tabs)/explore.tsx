import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ExploreCatalogView } from '@/features/explore/ExploreCatalogView';
import { useFavoritesStore } from '@/stores/favorites.store';
import { useProgramsStore } from '@/stores/programs.store';

export default function ExploreScreen() {
  const router = useRouter();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const programProgress = useProgramsStore((s) => s.progress);

  return (
    <ScreenContainer>
      <ExploreCatalogView
        favoriteIds={favoriteIds}
        programProgress={programProgress}
        onStartProgramDay={(program, day) =>
          router.push({
            pathname: '/session/[slug]',
            params: {
              slug: day.techniqueSlug,
              minutes: String(day.minutes),
              programId: program.id,
              programDay: String(day.day),
            },
          })
        }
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
