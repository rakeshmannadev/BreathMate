import { Pressable, StyleSheet, Text, View } from "react-native";

import { BreathingGuideVisual } from "@/components/breathing/BreathingGuideVisual";
import { PrimaryButton, SecondaryButton } from "@/components/common/Buttons";
import { CalmCard } from "@/components/common/CalmCard";
import { ErrorStateView } from "@/components/common/StateViews";
import type { SessionSnapshot } from "@/domain/breathing/sessionEngine";
import type { BreathingTechnique } from "@/domain/breathing/types";
import { useAppTheme } from "@/hooks/use-app-theme";
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from "@/theme/tokens";

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface GuidedSessionViewProps {
  technique: BreathingTechnique;
  plannedMinutes: number;
  snapshot: SessionSnapshot | null;
  hapticsEnabled: boolean;
  persistenceError?: string | null;
  onBegin: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkipHold: () => void;
  onEnd: () => void;
  onClose: () => void;
}

export function GuidedSessionView({
  technique,
  plannedMinutes,
  snapshot,
  hapticsEnabled,
  persistenceError,
  onBegin,
  onPause,
  onResume,
  onSkipHold,
  onEnd,
  onClose,
}: GuidedSessionViewProps) {
  const theme = useAppTheme();

  if (!snapshot || snapshot.status === "idle") {
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>
            READY TO PRACTICE
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {technique.name}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Approximate duration: {plannedMinutes} min
          </Text>
        </View>

        <CalmCard elevated>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Before you begin
          </Text>
          {technique.safetyNotes.map((note) => (
            <Text
              key={note}
              style={[styles.cardBody, { color: theme.textSecondary }]}
            >
              • {note}
            </Text>
          ))}
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {hapticsEnabled ? "Haptic cues: On" : "Haptic cues: Off"} · You can
            pause or stop at any time.
          </Text>
        </CalmCard>

        <View style={styles.actions}>
          <PrimaryButton
            label="Begin session"
            accessibilityLabel={`Begin ${technique.name} session`}
            onPress={onBegin}
          />
          <SecondaryButton
            label="Cancel"
            accessibilityLabel="Cancel and go back"
            onPress={onClose}
          />
        </View>
      </View>
    );
  }

  if (
    snapshot.status === "completed" ||
    snapshot.status === "ended-early" ||
    snapshot.status === "interrupted"
  ) {
    const isCompleted = snapshot.status === "completed";
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>
            {isCompleted ? "SESSION COMPLETE" : "SESSION ENDED"}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {technique.name}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {isCompleted
              ? "Thank you for taking a few quiet minutes for your practice."
              : "Your session was stopped. You can return anytime."}
          </Text>
        </View>

        <CalmCard elevated>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Time practised
            </Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {formatMmSs(snapshot.elapsedSeconds)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Completed cycles
            </Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {snapshot.completedCycles}
            </Text>
          </View>
        </CalmCard>

        {persistenceError ? (
          <ErrorStateView message={persistenceError} />
        ) : null}

        <PrimaryButton
          label="Done"
          accessibilityLabel="Finish and return"
          onPress={onClose}
        />
      </View>
    );
  }

  const isPaused = snapshot.status === "paused";
  const rhythmSummary = technique.cycle.phases
    .map((p) => `${p.type.toUpperCase()} ${p.durationSeconds}`)
    .join("  ·  ");

  return (
    <View style={styles.activeCanvas}>

      <View style={styles.activeHeader}>
        <Text style={styles.activeTitle}>{technique.name}</Text>
        <Text style={styles.rhythmSubtitle}>{rhythmSummary}</Text>
        <View style={styles.progressPill}>
          <Text style={styles.progressPillText}>
            Cycle {snapshot.completedCycles + 1} ·{" "}
            {formatMmSs(snapshot.elapsedSeconds)} /{" "}
            {formatMmSs(snapshot.targetDurationSeconds)}
          </Text>
        </View>
      </View>

      {isPaused ? (
        <View style={styles.pausedBanner}>
          <Text style={styles.pausedText}>
            Session paused. Take your time and resume when ready.
          </Text>
        </View>
      ) : null}

      <View style={styles.visualCenter}>
        <BreathingGuideVisual
          snapshot={snapshot}
          phases={technique.cycle.phases}
        />
      </View>

      <View style={styles.controls}>
        <View style={styles.skipSlot}>
          {snapshot.canSkipCurrentPhase ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip optional breath hold"
              onPress={onSkipHold}
              style={({ pressed }) => [
                styles.immersivePill,
                styles.skipPill,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.immersivePillText}>Skip hold</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.primaryControlsRow}>
          <View style={styles.controlHalf}>
            {isPaused ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Resume breathing session"
                onPress={onResume}
                style={({ pressed }) => [
                  styles.immersivePill,
                  styles.resumePill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.resumePillText}>Resume</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pause breathing session"
                onPress={onPause}
                style={({ pressed }) => [
                  styles.immersivePill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.immersivePillText}>Pause</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.controlHalf}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="End breathing session"
              onPress={onEnd}
              style={({ pressed }) => [
                styles.immersivePill,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.immersivePillText}>End session</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "space-between",
    gap: AppSpacing.lg,
    paddingHorizontal: AppSpacing.lg,
    paddingVertical: AppSpacing.lg,
  },
  topBar: {
    gap: AppSpacing.xs,
  },
  eyebrow: {
    ...AppTypography.label,
    letterSpacing: 1.2,
  },
  title: {
    ...AppTypography.hero,
  },
  subtitle: {
    ...AppTypography.body,
  },
  cardTitle: {
    ...AppTypography.subtitle,
  },
  cardBody: {
    ...AppTypography.caption,
  },
  meta: {
    ...AppTypography.caption,
    marginTop: AppSpacing.xs,
  },
  actions: {
    gap: AppSpacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: AppSpacing.xs,
  },
  summaryLabel: {
    ...AppTypography.body,
  },
  summaryValue: {
    ...AppTypography.subtitle,
  },
  activeCanvas: {
    flex: 1,
    backgroundColor: "#121013",
    justifyContent: "space-between",
    paddingHorizontal: AppSpacing.lg,
    paddingTop: AppSpacing.lg,
    paddingBottom: AppSpacing.xl,
    gap: AppSpacing.sm,
    overflow: "hidden",
  },
  activeHeader: {
    alignItems: "center",
    gap: AppSpacing.xs,
  },
  activeTitle: {
    ...AppTypography.title,
    color: "#FFFFFF",
    textAlign: "center",
  },
  rhythmSubtitle: {
    ...AppTypography.label,
    fontSize: 12,
    letterSpacing: 1.1,
    color: "rgba(255, 255, 255, 0.72)",
    textAlign: "center",
  },
  progressPill: {
    marginTop: AppSpacing.xs,
    borderRadius: AppRadii.pill,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: AppSpacing.md,
    paddingVertical: 5,
  },
  progressPillText: {
    ...AppTypography.caption,
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.88)",
  },
  pausedBanner: {
    alignItems: "center",
    borderRadius: AppRadii.md,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.sm,
  },
  pausedText: {
    ...AppTypography.caption,
    color: "#FFFFFF",
    textAlign: "center",
  },
  visualCenter: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  controls: {
    gap: AppSpacing.sm,
  },
  skipSlot: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
  },
  primaryControlsRow: {
    flexDirection: "row",
    gap: AppSpacing.sm,
  },
  controlHalf: {
    flex: 1,
  },
  immersivePill: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: AppSpacing.lg,
  },
  skipPill: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  resumePill: {
    backgroundColor: "#F7F2F4",
    borderColor: "#F7F2F4",
  },
  immersivePillText: {
    ...AppTypography.bodyMedium,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  resumePillText: {
    ...AppTypography.bodyMedium,
    fontWeight: "600",
    color: "#690005",
  },
  pressed: {
    opacity: 0.8,
  },
});
