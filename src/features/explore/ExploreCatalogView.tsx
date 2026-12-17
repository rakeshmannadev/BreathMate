import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SymbolView } from 'expo-symbols';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { EmptyStateView, ErrorStateView } from '@/components/common/StateViews';
import type {
  BreathingTechnique,
  TechniqueCategory,
} from '@/domain/breathing/types';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  type TechniqueCatalogService,
  techniqueCatalogService,
} from '@/services/techniqueCatalog.service';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

export type ExploreFilter =
  | 'all'
  | 'favorites'
  | 'stress'
  | 'focus'
  | 'sleep'
  | 'quick-reset'
  | TechniqueCategory;

const FILTER_OPTIONS: { id: ExploreFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'stress', label: 'Stress relief' },
  { id: 'focus', label: 'Focus & energy' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'quick-reset', label: 'Quick reset' },
  { id: 'favorites', label: 'Favourites' },
];
const CATEGORY_LABELS: Record<BreathingTechnique['category'], string> = {
  beginner: 'Relaxation',
  relaxation: 'Stress relief',
  'wind-down': 'Sleep',
  focus: 'Focus & energy',
};

export interface ExploreCatalogViewProps {
  catalog?: TechniqueCatalogService;
  favoriteIds: readonly string[];
  onToggleFavorite: (techniqueId: string) => void;
  onSelectTechnique: (technique: BreathingTechnique) => void;
}

export function ExploreCatalogView({
  catalog = techniqueCatalogService,
  favoriteIds,
  onToggleFavorite,
  onSelectTechnique,
}: ExploreCatalogViewProps) {
  const theme = useAppTheme();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ExploreFilter>('all');

  const loadError = catalog.getLoadError();

  const filteredTechniques = useMemo(() => {
    if (loadError) return [];

    const searched = catalog.searchTechniques(query);
    if (activeFilter === 'all') {
      return searched;
    }
    if (activeFilter === 'favorites') {
      return searched.filter((t) => favoriteIds.includes(t.id));
    }
    if (activeFilter === 'stress') {
      return searched.filter((t) =>
        t.category === 'relaxation' || t.category === 'beginner'
      );
    }
    if (activeFilter === 'focus') {
      return searched.filter((t) => t.category === 'focus');
    }
    if (activeFilter === 'sleep') {
      return searched.filter((t) => t.category === 'wind-down');
    }
    if (activeFilter === 'quick-reset') {
      return searched.filter((t) =>
        t.estimatedMinutes.some((minutes) => minutes <= 3)
      );
    }
    if (
      activeFilter === 'beginner' ||
      activeFilter === 'relaxation' ||
      activeFilter === 'wind-down'
    ) {
      return searched.filter((t) => t.category === activeFilter);
    }
    return searched;
  }, [activeFilter, catalog, favoriteIds, loadError, query]);

  if (loadError) {
    return (
      <ErrorStateView title="Unable to load catalogue" message={loadError} />
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
            Browse techniques
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            Explore catalog
          </Text>
        </View>
        <View
          style={[
            styles.countPill,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.countText, { color: theme.textSecondary }]}>
            {catalog.getAllTechniques().length} sessions
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <TextInput
          accessibilityLabel="Search breathing techniques"
          placeholder="Search techniques or tags…"
          placeholderTextColor={theme.textMuted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: theme.text }]}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            style={styles.clearButton}
          >
            <Text style={[styles.clearText, { color: theme.accent }]}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View
        style={[
          styles.mochiBanner,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={[styles.mochiAvatar, { backgroundColor: theme.surfaceMuted }]}>
          <Svg width={54} height={54} viewBox="0 0 80 80" accessibilityLabel="Mochi">
            <Path d="M18 31L15 13l16 12M62 31l3-18-16 12" fill="#FFF5F0" />
            <Ellipse cx="40" cy="43" rx="28" ry="24" fill="#FFF5F0" />
            <Ellipse cx="40" cy="52" rx="16" ry="10" fill="#FFE4DC" />
            <Path d="M28 40q5 5 10 0M42 40q5 5 10 0" fill="none" stroke="#271816" strokeWidth="2" strokeLinecap="round" />
            <Ellipse cx="40" cy="46" rx="3" ry="2" fill="#D9382E" />
          </Svg>
        </View>
        <View style={styles.mochiCopy}>
          <Text style={[styles.mochiTitle, { color: theme.text }]}>
            Guided by Mochi
          </Text>
          <Text style={[styles.mochiText, { color: theme.textSecondary }]}>
            Pick a rhythm for stress relief, sharp focus, or restful sleep.
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {FILTER_OPTIONS.map((option) => {
          const selected = activeFilter === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityLabel={`Filter: ${option.label}`}
              accessibilityState={{ selected }}
              onPress={() => setActiveFilter(option.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? '#FFFFFF' : theme.surface,
                  borderColor: selected ? '#FFFFFF' : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipLabel,
                  { color: selected ? '#161317' : theme.textSecondary },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {filteredTechniques.length === 0 ? (
        <EmptyStateView
          title="No matching techniques"
          description={
            activeFilter === 'favorites' && query.trim().length === 0
              ? 'Tap the star on any technique to save it to your favourites.'
              : 'Try a different search term or category filter.'
          }
          actionLabel="Show all techniques"
          onAction={() => {
            setQuery('');
            setActiveFilter('all');
          }}
        />
      ) : (
        <View style={styles.list}>
          {filteredTechniques.map((technique) => (
            <View
              key={technique.id}
              style={[
                styles.catalogItem,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${technique.name}`}
                onPress={() => onSelectTechnique(technique)}
                style={({ pressed }) => [
                  styles.catalogMain,
                  { opacity: pressed ? 0.86 : 1 },
                ]}
              >
                <View
                  style={[
                    styles.catalogIcon,
                    { backgroundColor: theme.surfaceMuted },
                  ]}
                >
                  <SymbolView
                    name={{
                      ios: technique.category === 'focus'
                        ? 'square.grid.2x2'
                        : technique.category === 'wind-down'
                          ? 'moon.zzz'
                          : 'wind',
                      android: technique.category === 'focus'
                        ? 'grid_view'
                        : technique.category === 'wind-down'
                          ? 'bedtime'
                          : 'air',
                      web: technique.category === 'focus'
                        ? 'grid_view'
                        : technique.category === 'wind-down'
                          ? 'bedtime'
                          : 'air',
                    }}
                    tintColor={
                      technique.category === 'focus'
                        ? '#6DD6E2'
                        : theme.accent
                    }
                    size={20}
                  />
                </View>
                <View style={styles.catalogCopy}>
                  <Text style={[styles.catalogTitle, { color: theme.text }]}>
                    {technique.name}
                  </Text>
                  <Text style={[styles.catalogMeta, { color: theme.textSecondary }]}>
                    {CATEGORY_LABELS[technique.category]} ·{' '}
                    {technique.estimatedMinutes[0] ?? 3} min
                  </Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  favoriteIds.includes(technique.id)
                    ? `Remove ${technique.name} from favourites`
                    : `Add ${technique.name} to favourites`
                }
                hitSlop={8}
                onPress={() => onToggleFavorite(technique.id)}
                style={styles.favoriteButton}
              >
                <SymbolView
                  name={{
                    ios: favoriteIds.includes(technique.id)
                      ? 'star.fill'
                      : 'star',
                    android: favoriteIds.includes(technique.id)
                      ? 'star'
                      : 'star_border',
                    web: favoriteIds.includes(technique.id)
                      ? 'star'
                      : 'star_border',
                  }}
                  tintColor={
                    favoriteIds.includes(technique.id)
                      ? theme.accent
                      : theme.textMuted
                  }
                  size={22}
                />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: AppSpacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: AppSpacing.md,
  },
  headerCopy: {
    gap: 4,
  },
  eyebrow: {
    ...AppTypography.body,
  },
  title: {
    ...AppTypography.title,
  },
  countPill: {
    minHeight: 36,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    ...AppTypography.label,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    minHeight: MIN_TOUCH_TARGET,
  },
  searchInput: {
    flex: 1,
    ...AppTypography.body,
    paddingVertical: AppSpacing.sm,
  },
  clearButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingLeft: AppSpacing.sm,
  },
  clearText: {
    ...AppTypography.label,
  },
  mochiBanner: {
    minHeight: 88,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  mochiAvatar: {
    width: 56,
    height: 56,
    borderRadius: AppRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mochiCopy: {
    flex: 1,
    gap: 4,
  },
  mochiTitle: {
    ...AppTypography.subtitle,
  },
  mochiText: {
    ...AppTypography.caption,
  },
  chipsRow: {
    gap: AppSpacing.sm,
    paddingVertical: AppSpacing.xs,
  },
  chip: {
    minHeight: 40,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: {
    ...AppTypography.label,
  },
  list: {
    gap: AppSpacing.md,
  },
  catalogItem: {
    minHeight: 76,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  catalogMain: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.md,
  },
  catalogIcon: {
    width: 40,
    height: 40,
    borderRadius: AppRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catalogCopy: {
    flex: 1,
    gap: 2,
  },
  catalogTitle: {
    ...AppTypography.subtitle,
    fontSize: 16,
  },
  catalogMeta: {
    ...AppTypography.label,
    fontSize: 12,
  },
  favoriteButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
