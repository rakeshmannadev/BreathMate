import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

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
  soundEnabled?: boolean;
  countdownSeconds?: number | null;
  persistenceError?: string | null;
  onBegin: () => void;
  onCancelCountdown?: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkipHold: () => void;
  onEnd: () => void;
  onClose: () => void;
  onToggleHaptics?: (enabled: boolean) => void;
  onToggleSound?: (enabled: boolean) => void;
  onChangeMinutes?: (minutes: number) => void;
}

const MIN_SESSION_MINUTES = 1;
const MAX_SESSION_MINUTES = 60;

export function GuidedSessionView({
  technique,
  plannedMinutes,
  snapshot,
  hapticsEnabled,
  soundEnabled = true,
  countdownSeconds = null,
  persistenceError,
  onBegin,
  onCancelCountdown,
  onPause,
  onResume,
  onSkipHold,
  onEnd,
  onClose,
  onToggleHaptics,
  onToggleSound,
  onChangeMinutes,
}: GuidedSessionViewProps) {
  const theme = useAppTheme();

  if (
    (!snapshot || snapshot.status === "idle") &&
    countdownSeconds !== null &&
    countdownSeconds > 0
  ) {
    return (
      <View style={styles.activeCanvas}>
        <View style={styles.activeHeader}>
          <Text style={styles.countdownEyebrow}>GET READY</Text>
          <Text style={styles.activeTitle}>{technique.name}</Text>
        </View>

        <View style={styles.countdownCenter}>
          <Text
            style={styles.countdownNumber}
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Starting in ${countdownSeconds}`}
          >
            {countdownSeconds}
          </Text>
          <Text style={styles.countdownHint}>
            Settle into a comfortable position…
          </Text>
        </View>

        <View style={styles.countdownFooter}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel countdown"
            onPress={onCancelCountdown ?? onClose}
            style={({ pressed }) => [
              styles.immersivePill,
              styles.countdownCancelPill,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.immersivePillText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!snapshot || snapshot.status === "idle") {
    const canDecrease = plannedMinutes > MIN_SESSION_MINUTES;
    const canIncrease = plannedMinutes < MAX_SESSION_MINUTES;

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

        <ScrollView
          style={styles.preStartScroll}
          contentContainerStyle={styles.preStartScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <CalmCard elevated>
            <View style={styles.setupSection}>
              <View style={styles.durationHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Duration
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Decrease duration"
                    accessibilityState={{ disabled: !canDecrease }}
                    disabled={!canDecrease || !onChangeMinutes}
                    onPress={() =>
                      onChangeMinutes?.(
                        Math.max(MIN_SESSION_MINUTES, plannedMinutes - 1)
                      )
                    }
                    style={[
                      styles.stepperButton,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                        opacity: canDecrease ? 1 : 0.4,
                      },
                    ]}
                  >
                    <Text style={[styles.stepperText, { color: theme.text }]}>
                      −
                    </Text>
                  </Pressable>
                  <Text
                    style={[styles.stepperValue, { color: theme.accent }]}
                    accessibilityLabel={`${plannedMinutes} minutes selected`}
                  >
                    {plannedMinutes} min
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Increase duration"
                    accessibilityState={{ disabled: !canIncrease }}
                    disabled={!canIncrease || !onChangeMinutes}
                    onPress={() =>
                      onChangeMinutes?.(
                        Math.min(MAX_SESSION_MINUTES, plannedMinutes + 1)
                      )
                    }
                    style={[
                      styles.stepperButton,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                        opacity: canIncrease ? 1 : 0.4,
                      },
                    ]}
                  >
                    <Text style={[styles.stepperText, { color: theme.text }]}>
                      +
                    </Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.durationPresetRow}>
                {technique.estimatedMinutes.map((minutesOption) => {
                  const selected = plannedMinutes === minutesOption;
                  return (
                    <Pressable
                      key={minutesOption}
                      accessibilityRole="button"
                      accessibilityLabel={`${minutesOption} minute duration`}
                      accessibilityState={{ selected }}
                      disabled={!onChangeMinutes}
                      onPress={() => onChangeMinutes?.(minutesOption)}
                      style={[
                        styles.durationChip,
                        {
                          backgroundColor: selected
                            ? theme.accentSoft
                            : theme.surfaceMuted,
                          borderColor: selected ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.durationChipLabel,
                          { color: selected ? theme.accent : theme.text },
                        ]}
                      >
                        {minutesOption} min
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[styles.divider, { backgroundColor: theme.border }]}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>
                  Sound cues
                </Text>
                <Text
                  style={[styles.cardBody, { color: theme.textSecondary }]}
                >
                  Soft chimes for inhale, hold, and exhale.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Toggle sound cues"
                value={soundEnabled}
                onValueChange={(value) => onToggleSound?.(value)}
                disabled={!onToggleSound}
                trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
                thumbColor={
                  soundEnabled ? theme.accentText : theme.textSecondary
                }
              />
            </View>

            <View
              style={[styles.divider, { backgroundColor: theme.border }]}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>
                  Haptic cues
                </Text>
                <Text
                  style={[styles.cardBody, { color: theme.textSecondary }]}
                >
                  Gentle vibration on phase transitions.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Toggle haptic cues"
                value={hapticsEnabled}
                onValueChange={(value) => onToggleHaptics?.(value)}
                disabled={!onToggleHaptics}
                trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
                thumbColor={
                  hapticsEnabled ? theme.accentText : theme.textSecondary
                }
              />
            </View>
          </CalmCard>

          <CalmCard>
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
              {hapticsEnabled ? "Haptic cues: On" : "Haptic cues: Off"} ·{" "}
              {soundEnabled ? "Sound cues: On" : "Sound cues: Off"} · You can
              pause or stop at any time.
            </Text>
          </CalmCard>
        </ScrollView>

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
        <View style={styles.activeMetaRow}>
          <View style={styles.progressPill}>
            <Text style={styles.progressPillText}>
              Cycle {snapshot.completedCycles + 1} ·{" "}
              {formatMmSs(snapshot.elapsedSeconds)} /{" "}
              {formatMmSs(snapshot.targetDurationSeconds)}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={soundEnabled ? "Mute sound" : "Unmute sound"}
            accessibilityState={{ selected: !soundEnabled }}
            disabled={!onToggleSound}
            onPress={() => onToggleSound?.(!soundEnabled)}
            style={({ pressed }) => [
              styles.mutePill,
              !soundEnabled && styles.mutePillMuted,
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={
                soundEnabled
                  ? { ios: "speaker.wave.2.fill", android: "volume_up", web: "volume_up" }
                  : { ios: "speaker.slash.fill", android: "volume_off", web: "volume_off" }
              }
              tintColor={soundEnabled ? "#E3BEB9" : "#FFFFFF"}
              size={15}
            />
            <Text
              style={[
                styles.mutePillText,
                !soundEnabled && styles.mutePillTextMuted,
              ]}
            >
              {soundEnabled ? "Sound on" : "Muted"}
            </Text>
          </Pressable>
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
  preStartScroll: {
    flex: 1,
  },
  preStartScrollContent: {
    gap: AppSpacing.md,
    paddingBottom: AppSpacing.xs,
  },
  setupSection: {
    gap: AppSpacing.sm,
  },
  durationHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AppSpacing.sm,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: AppSpacing.sm,
  },
  stepperButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: {
    ...AppTypography.title,
    lineHeight: 24,
  },
  stepperValue: {
    ...AppTypography.subtitle,
    minWidth: 56,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  durationPresetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: AppSpacing.xs,
  },
  durationChip: {
    minHeight: 36,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  durationChipLabel: {
    ...AppTypography.label,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AppSpacing.md,
  },
  switchCopy: {
    flex: 1,
    gap: 2,
  },
  switchLabel: {
    ...AppTypography.subtitle,
    fontSize: 16,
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
  activeMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: AppSpacing.xs,
  },
  mutePill: {
    minHeight: 36,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    borderColor: "#46312D",
    backgroundColor: "#241918",
    paddingHorizontal: AppSpacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mutePillMuted: {
    borderColor: "#6DD6E2",
    backgroundColor: "#2C2327",
  },
  mutePillText: {
    ...AppTypography.label,
    fontSize: 12,
    color: "#E3BEB9",
  },
  mutePillTextMuted: {
    color: "#FFFFFF",
  },
  countdownEyebrow: {
    ...AppTypography.label,
    color: "#E3BEB9",
    letterSpacing: 1.4,
  },
  countdownCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: AppSpacing.md,
  },
  countdownNumber: {
    fontSize: 88,
    lineHeight: 96,
    fontWeight: "600",
    color: "#FFFFFF",
    fontVariant: ["tabular-nums"],
  },
  countdownHint: {
    ...AppTypography.body,
    color: "#E3BEB9",
    textAlign: "center",
  },
  countdownFooter: {
    alignItems: "center",
  },
  countdownCancelPill: {
    minWidth: 160,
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
