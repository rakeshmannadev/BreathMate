import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CalmCard } from '@/components/common/CalmCard';
import type { BreathingTechnique } from '@/domain/breathing/types';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

export interface TechniqueCardProps {
  technique: BreathingTechnique;
  isFavorite: boolean;
  onToggleFavorite: (techniqueId: string) => void;
  onPress: (technique: BreathingTechnique) => void;
}

const CATEGORY_LABELS: Record<BreathingTechnique['category'], string> = {
  beginner: 'Beginner',
  relaxation: 'Relaxation',
  'wind-down': 'Wind Down',
  focus: 'Focus',
};

export function formatDurationRange(minutes: number[]): string {
  if (minutes.length === 0) return '';
  if (minutes.length === 1) return `${minutes[0]} min`;
  const min = Math.min(...minutes);
  const max = Math.max(...minutes);
  return `${min}–${max} min`;
}

export function TechniqueCard({
  technique,
  isFavorite,
  onToggleFavorite,
  onPress,
}: TechniqueCardProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${technique.name}, ${CATEGORY_LABELS[technique.category]}, ${formatDurationRange(technique.estimatedMinutes)}${technique.hasBreathHold ? ', includes optional hold' : ''}`}
      accessibilityHint="Opens technique details"
      onPress={() => onPress(technique)}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <CalmCard>
        <View style={styles.topRow}>
          <View style={styles.badgesRow}>
            <View
              style={[styles.badge, { backgroundColor: theme.accentSoft }]}
            >
              <Text style={[styles.badgeText, { color: theme.accent }]}>
                {CATEGORY_LABELS[technique.category]}
              </Text>
            </View>
            {technique.hasBreathHold ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: theme.surfaceElevated },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: theme.textSecondary }]}
                >
                  Optional hold
                </Text>
              </View>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite
                ? `Remove ${technique.name} from favourites`
                : `Add ${technique.name} to favourites`
            }
            accessibilityState={{ selected: isFavorite }}
            hitSlop={8}
            onPress={() => onToggleFavorite(technique.id)}
            style={styles.favoriteButton}
          >
            <Text
              style={[
                styles.favoriteIcon,
                { color: isFavorite ? theme.accent : theme.textMuted },
              ]}
            >
              {isFavorite ? '★' : '☆'}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.title, { color: theme.text }]}>
          {technique.name}
        </Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>
          {technique.shortDescription}
        </Text>

        <View style={styles.footerRow}>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {formatDurationRange(technique.estimatedMinutes)} ·{' '}
            {technique.cycle.phases.length} phases
          </Text>
          <Text style={[styles.linkText, { color: theme.accent }]}>
            Details →
          </Text>
        </View>
      </CalmCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: AppSpacing.sm,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.xs,
    flex: 1,
  },
  badge: {
    borderRadius: AppRadii.pill,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: AppSpacing.xs,
  },
  badgeText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  favoriteButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  favoriteIcon: {
    fontSize: 22,
    lineHeight: 26,
  },
  title: {
    ...AppTypography.subtitle,
  },
  description: {
    ...AppTypography.body,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: AppSpacing.xs,
  },
  meta: {
    ...AppTypography.caption,
  },
  linkText: {
    ...AppTypography.label,
  },
});
