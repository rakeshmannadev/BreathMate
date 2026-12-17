import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/common/Buttons';
import { CalmCard } from '@/components/common/CalmCard';
import type {
  BreathingChannel,
  BreathingPhase,
  BreathingTechnique,
} from '@/domain/breathing/types';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

const CHANNEL_LABELS: Record<BreathingChannel, string> = {
  nose: 'Through nose',
  mouth: 'Through mouth',
  comfortable: 'Nose or mouth',
  none: 'Gentle pause',
};

function formatPhaseChip(phase: BreathingPhase): string {
  const label = phase.shortInstruction ?? phase.type;
  return `${label} ${phase.durationSeconds}s`;
}

function resolveInitialMinutes(
  estimatedMinutes: number[],
  preferredMinutes?: number
): number {
  if (preferredMinutes && estimatedMinutes.includes(preferredMinutes)) {
    return preferredMinutes;
  }
  return estimatedMinutes[0] ?? 3;
}

export interface TechniqueDetailViewProps {
  technique: BreathingTechnique;
  isFavorite: boolean;
  defaultDurationMinutes?: number;
  onToggleFavorite: (techniqueId: string) => void;
  onStartSession: (technique: BreathingTechnique, minutes: number) => void;
}

export function TechniqueDetailView({
  technique,
  isFavorite,
  defaultDurationMinutes,
  onToggleFavorite,
  onStartSession,
}: TechniqueDetailViewProps) {
  const theme = useAppTheme();
  const [selectedMinutes, setSelectedMinutes] = useState<number>(() =>
    resolveInitialMinutes(technique.estimatedMinutes, defaultDurationMinutes)
  );

  const cycleSeconds = technique.cycle.phases.reduce(
    (sum, phase) => sum + phase.durationSeconds,
    0
  );

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>
            {technique.category.toUpperCase()} · {technique.difficulty.toUpperCase()}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {technique.name}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isFavorite
              ? `Remove ${technique.name} from favourites`
              : `Add ${technique.name} to favourites`
          }
          accessibilityState={{ selected: isFavorite }}
          onPress={() => onToggleFavorite(technique.id)}
          style={[
            styles.favoritePill,
            {
              backgroundColor: isFavorite
                ? theme.accentSoft
                : theme.surfaceElevated,
              borderColor: isFavorite ? theme.accent : theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.favoriteLabel,
              { color: isFavorite ? theme.accent : theme.textSecondary },
            ]}
          >
            {isFavorite ? '★ Saved' : '☆ Save'}
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.description, { color: theme.textSecondary }]}>
        {technique.description}
      </Text>

      <CalmCard elevated>
        <View style={styles.cycleHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Breathing rhythm
          </Text>
          <Text style={[styles.cycleTotal, { color: theme.accent }]}>
            {cycleSeconds}s cycle
          </Text>
        </View>
        <Text style={[styles.sequenceText, { color: theme.textSecondary }]}>
          {technique.cycle.phases.map(formatPhaseChip).join('  →  ')}
        </Text>
        {technique.hasBreathHold ? (
          <Text style={[styles.holdNotice, { color: theme.textMuted }]}>
            Includes an optional hold phase that you can skip at any time.
          </Text>
        ) : null}
      </CalmCard>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Phase instructions
        </Text>
        <View style={styles.phaseList}>
          {technique.cycle.phases.map((phase, index) => (
            <CalmCard key={phase.id}>
              <View style={styles.phaseHeader}>
                <Text style={[styles.phaseTitle, { color: theme.text }]}>
                  {index + 1}. {phase.shortInstruction ?? phase.type}
                </Text>
                <Text style={[styles.phaseDuration, { color: theme.accent }]}>
                  {phase.durationSeconds}s
                </Text>
              </View>
              <Text style={[styles.phaseBody, { color: theme.textSecondary }]}>
                {phase.instruction}
              </Text>
              <Text style={[styles.phaseMeta, { color: theme.textMuted }]}>
                {CHANNEL_LABELS[phase.channel]}
                {phase.isSkippable ? ' · Optional (skippable)' : ''}
              </Text>
            </CalmCard>
          ))}
        </View>
      </View>

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Safety notes
        </Text>
        <View style={styles.notesList}>
          {technique.safetyNotes.map((note) => (
            <Text
              key={note}
              style={[styles.noteItem, { color: theme.textSecondary }]}
            >
              • {note}
            </Text>
          ))}
        </View>
      </CalmCard>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Choose duration
        </Text>
        <View style={styles.durationRow}>
          {technique.estimatedMinutes.map((minutes) => {
            const selected = selectedMinutes === minutes;
            return (
              <Pressable
                key={minutes}
                accessibilityRole="button"
                accessibilityLabel={`${minutes} minute session`}
                accessibilityState={{ selected }}
                onPress={() => setSelectedMinutes(minutes)}
                style={[
                  styles.durationChip,
                  {
                    backgroundColor: selected
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.durationLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <PrimaryButton
        label={`Start ${selectedMinutes}-minute session`}
        accessibilityLabel={`Start ${selectedMinutes}-minute ${technique.name} session`}
        onPress={() => onStartSession(technique, selectedMinutes)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: AppSpacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: AppSpacing.md,
  },
  headerText: {
    flex: 1,
    gap: AppSpacing.xs,
  },
  eyebrow: {
    ...AppTypography.label,
    letterSpacing: 1,
  },
  title: {
    ...AppTypography.hero,
  },
  favoritePill: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteLabel: {
    ...AppTypography.label,
  },
  description: {
    ...AppTypography.body,
  },
  cycleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cycleTotal: {
    ...AppTypography.label,
  },
  sequenceText: {
    ...AppTypography.bodyMedium,
  },
  holdNotice: {
    ...AppTypography.caption,
  },
  section: {
    gap: AppSpacing.sm,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  phaseList: {
    gap: AppSpacing.sm,
  },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  phaseTitle: {
    ...AppTypography.bodyMedium,
    fontWeight: '600',
  },
  phaseDuration: {
    ...AppTypography.label,
  },
  phaseBody: {
    ...AppTypography.body,
  },
  phaseMeta: {
    ...AppTypography.caption,
  },
  notesList: {
    gap: AppSpacing.xs,
  },
  noteItem: {
    ...AppTypography.caption,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
  },
  durationChip: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 72,
    borderRadius: AppRadii.md,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationLabel: {
    ...AppTypography.label,
  },
});
