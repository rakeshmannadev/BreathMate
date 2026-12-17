import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { CalmCard } from '@/components/common/CalmCard';
import type { BreathingTechnique } from '@/domain/breathing/types';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

import { formatRhythmSummary } from './homeHelpers';
import { WindIcon } from './HomeIcons';

export interface RecommendedPracticeCardProps {
  technique: BreathingTechnique;
  reason: string;
  defaultMinutes: number;
  onStartSession: (technique: BreathingTechnique, minutes: number) => void;
  onViewDetails: (technique: BreathingTechnique) => void;
}

const CATEGORY_LABELS: Record<BreathingTechnique['category'], string> = {
  beginner: 'Beginner',
  relaxation: 'Relaxation',
  'wind-down': 'Wind Down',
  focus: 'Focus',
};

export function RecommendedPracticeCard({
  technique,
  reason,
  defaultMinutes,
  onStartSession,
  onViewDetails,
}: RecommendedPracticeCardProps) {
  const theme = useAppTheme();
  const availableDurations = technique.estimatedMinutes;
  const [customMinutes, setCustomMinutes] = useState<number | null>(null);

  const selectedMinutes =
    customMinutes !== null && availableDurations.includes(customMinutes)
      ? customMinutes
      : availableDurations.includes(defaultMinutes)
        ? defaultMinutes
        : (availableDurations[0] ?? 3);

  const rhythmSummary = formatRhythmSummary(technique);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Recommended practice
        </Text>
        <View
          style={[styles.reasonPill, { backgroundColor: theme.surfaceElevated }]}
        >
          <WindIcon size={13} color={theme.textSecondary} />
          <Text style={[styles.reasonText, { color: theme.textSecondary }]}>
            {reason}
          </Text>
        </View>
      </View>

      <CalmCard elevated style={styles.card}>
        <View style={styles.metaRow}>
          <View
            style={[styles.tagPill, { backgroundColor: theme.accentSoft }]}
          >
            <Text style={[styles.tagText, { color: theme.accent }]}>
              {CATEGORY_LABELS[technique.category]}
            </Text>
          </View>
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Text style={[styles.rhythmText, { color: theme.textSecondary }]}>
              {rhythmSummary}
            </Text>
          </View>
          {technique.hasBreathHold ? (
            <View
              style={[
                styles.tagPill,
                { backgroundColor: theme.surfaceMuted },
              ]}
            >
              <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                Optional hold
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.copyBlock}>
          <Text style={[styles.cardTitle, { color: '#161317' }]}>
            {technique.name}
          </Text>
          <Text style={[styles.cardBody, { color: '#5B403D' }]}>
            {technique.shortDescription}
          </Text>
        </View>

        <View style={styles.durationRow}>
          {availableDurations.map((minutes) => {
            const selected = selectedMinutes === minutes;
            return (
              <Pressable
                key={minutes}
                accessibilityRole="button"
                accessibilityLabel={`${minutes} minute duration`}
                accessibilityState={{ selected }}
                onPress={() => setCustomMinutes(minutes)}
                style={({ pressed }) => [
                  styles.durationChip,
                  {
                    backgroundColor: selected
                    ? '#D9382E'
                    : '#FFF8F7',
                  borderColor: selected ? '#D9382E' : '#E3BEB9',
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.durationLabel,
                    { color: selected ? '#FFFFFF' : '#271816' },
                  ]}
                >
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label={`Start breathing (${selectedMinutes} min)`}
            accessibilityLabel={`Start ${selectedMinutes}-minute ${technique.name} breathing session`}
            onPress={() => onStartSession(technique, selectedMinutes)}
          />
          <SecondaryButton
            label="View technique details"
            accessibilityLabel={`View details for ${technique.name}`}
            onPress={() => onViewDetails(technique)}
          />
        </View>
      </CalmCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: AppSpacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  reasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 5,
    borderRadius: AppRadii.pill,
  },
  reasonText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  card: {
    gap: AppSpacing.md,
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.xs,
  },
  tagPill: {
    borderRadius: AppRadii.pill,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 4,
  },
  tagText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  rhythmText: {
    ...AppTypography.label,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  copyBlock: {
    gap: AppSpacing.xs,
  },
  cardTitle: {
    ...AppTypography.title,
  },
  cardBody: {
    ...AppTypography.body,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
  },
  durationChip: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 68,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationLabel: {
    ...AppTypography.label,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    gap: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
});
