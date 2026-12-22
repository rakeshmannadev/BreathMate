import { SymbolView } from "expo-symbols";
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View,
} from "react-native";

import { BreathingGuideVisual } from "@/components/breathing/BreathingGuideVisual";
import { PrimaryButton, SecondaryButton } from "@/components/common/Buttons";
import { CalmCard } from "@/components/common/CalmCard";
import { ConfettiCelebration } from "@/components/common/ConfettiCelebration";
import { ErrorStateView } from "@/components/common/StateViews";
import { MochiCompanion } from "@/components/companion/MochiCompanion";
import type { SessionSnapshot } from "@/domain/breathing/sessionEngine";
import type { BreathingTechnique } from "@/domain/breathing/types";
import { isMoodShiftPositive } from "@/domain/progress/streaks";
import {
    AUDIO_MIX_MODES,
    getAudioMixLabel,
    getNextAudioMixMode,
} from "@/hooks/audioMix";
import {
    AMBIENT_SOUNDSCAPES,
    getAmbientSoundscapeLabel,
    getNextAmbientSoundscape,
} from "@/hooks/use-ambient-soundscape";
import { useAppTheme } from "@/hooks/use-app-theme";
import type {
    AmbientSoundscapeId,
    AudioMixMode,
    MoodFeel,
} from "@/storage/models";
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
  ambientSoundscape?: AmbientSoundscapeId;
  audioMixMode?: AudioMixMode;
  countdownSeconds?: number | null;
  persistenceError?: string | null;
  moodBefore?: MoodFeel | null;
  moodAfter?: MoodFeel | null;
  onSelectMoodAfter?: (mood: MoodFeel) => void;
  onSelectAmbientSoundscape?: (id: AmbientSoundscapeId) => void;
  onSelectAudioMixMode?: (mode: AudioMixMode) => void;
  onBegin: () => void;
  onCancelCountdown?: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkipHold: () => void;
  onEnd: () => void;
  onClose: () => void;
  onViewRewards?: () => void;
  onToggleHaptics?: (enabled: boolean) => void;
  onToggleSound?: (enabled: boolean) => void;
  onChangeMinutes?: (minutes: number) => void;
}

const MIN_SESSION_MINUTES = 1;
const MAX_SESSION_MINUTES = 60;

const COMPLETION_MOODS: readonly {
  mood: MoodFeel;
  iosIcon: string;
  androidIcon: string;
}[] = [
  { mood: "Calm", iosIcon: "face.smiling", androidIcon: "sentiment_satisfied" },
  { mood: "Focused", iosIcon: "target", androidIcon: "target" },
  { mood: "Tired", iosIcon: "moon.zzz", androidIcon: "bedtime" },
  {
    mood: "Stressed",
    iosIcon: "exclamationmark.circle",
    androidIcon: "sentiment_stressed",
  },
  { mood: "Anxious", iosIcon: "bolt.heart", androidIcon: "pulse_alert" },
];

export function GuidedSessionView({
  technique,
  plannedMinutes,
  snapshot,
  hapticsEnabled,
  soundEnabled = true,
  ambientSoundscape = "none",
  audioMixMode = "balanced",
  countdownSeconds = null,
  persistenceError,
  moodBefore = null,
  moodAfter = null,
  onSelectMoodAfter,
  onSelectAmbientSoundscape,
  onSelectAudioMixMode,
  onBegin,
  onCancelCountdown,
  onPause,
  onResume,
  onSkipHold,
  onEnd,
  onClose,
  onViewRewards,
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
                        Math.max(MIN_SESSION_MINUTES, plannedMinutes - 1),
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
                        Math.min(MAX_SESSION_MINUTES, plannedMinutes + 1),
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

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>
                  Sound cues
                </Text>
                <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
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

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>
                  Haptic cues
                </Text>
                <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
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

            {onSelectAmbientSoundscape ? (
              <>
                <View
                  style={[styles.divider, { backgroundColor: theme.border }]}
                />
                <View style={styles.setupSection}>
                  <Text style={[styles.switchLabel, { color: theme.text }]}>
                    Ambient soundscape
                  </Text>
                  <View style={styles.durationPresetRow}>
                    {AMBIENT_SOUNDSCAPES.map((item) => {
                      const selected = ambientSoundscape === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Ambient soundscape ${item.label}`}
                          accessibilityState={{ selected }}
                          onPress={() => onSelectAmbientSoundscape(item.id)}
                          style={[
                            styles.durationChip,
                            {
                              backgroundColor: selected
                                ? theme.accentSoft
                                : theme.surfaceMuted,
                              borderColor: selected
                                ? theme.accent
                                : theme.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.durationChipLabel,
                              { color: selected ? theme.accent : theme.text },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {ambientSoundscape !== "none" && onSelectAudioMixMode ? (
                    <View style={styles.setupSection}>
                      <Text style={[styles.switchLabel, { color: theme.text }]}>
                        Audio blend
                      </Text>
                      <View style={styles.durationPresetRow}>
                        {AUDIO_MIX_MODES.map((mode) => {
                          const selected = audioMixMode === mode.id;
                          return (
                            <Pressable
                              key={mode.id}
                              accessibilityRole="button"
                              accessibilityLabel={`Audio blend ${mode.label}`}
                              accessibilityState={{ selected }}
                              onPress={() => onSelectAudioMixMode(mode.id)}
                              style={[
                                styles.durationChip,
                                {
                                  backgroundColor: selected
                                    ? theme.accentSoft
                                    : theme.surfaceMuted,
                                  borderColor: selected
                                    ? theme.accent
                                    : theme.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.durationChipLabel,
                                  {
                                    color: selected ? theme.accent : theme.text,
                                  },
                                ]}
                              >
                                {mode.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <Text
                        style={[
                          styles.cardBody,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {
                          AUDIO_MIX_MODES.find((m) => m.id === audioMixMode)
                            ?.description
                        }
                        {ambientSoundscape === "drone" &&
                        audioMixMode !== "ambient-only"
                          ? " Tip: Pure Ambient blends best with Warm Drone."
                          : ""}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </>
            ) : null}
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
    const improved =
      moodBefore && moodAfter
        ? isMoodShiftPositive(moodBefore, moodAfter)
        : false;

    return (
      <View style={styles.completionRoot}>
        {isCompleted ? <ConfettiCelebration /> : null}
        <View style={styles.completionTopBar}>
          <Text style={[styles.completionRhythm, { color: theme.accent }]}>
            {technique.name}
            {technique.cycle.phases.length > 0
              ? ` · ${technique.cycle.phases.map((phase) => phase.durationSeconds).join("·")}`
              : ""}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close session summary"
            onPress={onClose}
            style={({ pressed }) => [
              styles.completionClose,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={{ ios: "xmark", android: "close", web: "close" }}
              tintColor={theme.textSecondary}
              size={20}
            />
          </Pressable>
        </View>

        <ScrollView
          style={styles.preStartScroll}
          contentContainerStyle={styles.completionScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.completionHero}>
            <MochiCompanion
              mood={moodAfter ?? moodBefore ?? "Calm"}
              sparks={isCompleted ? 5 : 0}
              size={128}
              backgroundColor="transparent"
            />
            <Text style={[styles.completionTitle, { color: theme.text }]}>
              {isCompleted ? "Session complete" : "Session ended"}
            </Text>
            <Text
              style={[styles.completionQuote, { color: theme.textSecondary }]}
            >
              {isCompleted
                ? "Mochi purrs: Nice steady cadence. A few calm minutes added to your practice."
                : "Your session was stopped. You can return anytime."}
            </Text>
          </View>

          <CalmCard elevated style={styles.completionSummaryCard}>
            <View style={styles.completionMetric}>
              <Text
                style={[
                  styles.completionMetricLabel,
                  { color: theme.textSecondary },
                ]}
              >
                Time breathed
              </Text>
              <Text
                style={[styles.completionMetricValue, { color: theme.text }]}
              >
                {formatMmSs(snapshot.elapsedSeconds)}
              </Text>
            </View>
            <View
              style={[
                styles.completionMetricDivider,
                { backgroundColor: theme.border },
              ]}
            />
            <View style={styles.completionMetric}>
              <Text
                style={[
                  styles.completionMetricLabel,
                  { color: theme.textSecondary },
                ]}
              >
                Completed cycles
              </Text>
              <Text
                style={[styles.completionMetricValue, { color: theme.text }]}
              >
                {snapshot.completedCycles}
              </Text>
            </View>
          </CalmCard>

          {isCompleted && onSelectMoodAfter ? (
            <CalmCard elevated style={styles.checkInCard}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                How do you feel now?
              </Text>
              <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
                {moodBefore
                  ? `You started feeling ${moodBefore}. Tap below to track your shift.`
                  : "Logging how you feel helps reveal which techniques calm you best."}
              </Text>
              <View style={styles.checkInMoodRow}>
                {COMPLETION_MOODS.map(({ mood, iosIcon, androidIcon }) => {
                  const selected = moodAfter === mood;
                  return (
                    <Pressable
                      key={mood}
                      accessibilityRole="button"
                      accessibilityLabel={`Feeling ${mood} now`}
                      accessibilityState={{ selected }}
                      onPress={() => onSelectMoodAfter(mood)}
                      style={styles.checkInMoodItem}
                    >
                      <View
                        style={[
                          styles.checkInMoodCircle,
                          {
                            backgroundColor: selected
                              ? theme.accent
                              : theme.surfaceMuted,
                            borderColor: selected ? theme.accent : theme.border,
                          },
                        ]}
                      >
                        <SymbolView
                          name={{
                            ios: iosIcon as never,
                            android: androidIcon as never,
                            web: androidIcon as never,
                          }}
                          tintColor={
                            selected ? theme.accentText : theme.textSecondary
                          }
                          size={18}
                        />
                      </View>
                      <Text
                        style={[
                          styles.checkInMoodLabel,
                          {
                            color: selected ? theme.text : theme.textSecondary,
                          },
                        ]}
                      >
                        {mood}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {moodAfter ? (
                <View
                  style={[
                    styles.shiftBanner,
                    {
                      backgroundColor: improved
                        ? theme.accentSoft
                        : theme.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.shiftText,
                      { color: improved ? theme.accent : theme.text },
                    ]}
                  >
                    {moodBefore && moodBefore !== moodAfter
                      ? `${moodBefore} → ${moodAfter} · ${
                          improved
                            ? "Nice shift — keep this rhythm handy."
                            : "Logged for your insights."
                        }`
                      : `Logged: feeling ${moodAfter}.`}
                  </Text>
                </View>
              ) : null}
            </CalmCard>
          ) : null}

          {persistenceError ? (
            <ErrorStateView message={persistenceError} />
          ) : null}
        </ScrollView>

        {isCompleted ? (
          <View style={styles.completionActions}>
            <SecondaryButton
              label="Back to home"
              accessibilityLabel="Back to home"
              onPress={onClose}
              style={styles.completionActionButton}
            />
            <PrimaryButton
              label="View rewards"
              accessibilityLabel="View rewards"
              onPress={onViewRewards ?? onClose}
              style={styles.completionActionButton}
            />
          </View>
        ) : (
          <PrimaryButton
            label="Done"
            accessibilityLabel="Finish and return"
            onPress={onClose}
          />
        )}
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
                  ? {
                      ios: "speaker.wave.2.fill",
                      android: "volume_up",
                      web: "volume_up",
                    }
                  : {
                      ios: "speaker.slash.fill",
                      android: "volume_off",
                      web: "volume_off",
                    }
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
          {onSelectAmbientSoundscape ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ambient soundscape: ${getAmbientSoundscapeLabel(ambientSoundscape)}. Tap to switch`}
              onPress={() =>
                onSelectAmbientSoundscape(
                  getNextAmbientSoundscape(ambientSoundscape),
                )
              }
              style={({ pressed }) => [
                styles.mutePill,
                ambientSoundscape !== "none" && styles.mutePillMuted,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.mutePillText,
                  ambientSoundscape !== "none" && styles.mutePillTextMuted,
                ]}
              >
                {ambientSoundscape === "none"
                  ? "Ambient: Off"
                  : `Ambient: ${getAmbientSoundscapeLabel(ambientSoundscape)}`}
              </Text>
            </Pressable>
          ) : null}
          {ambientSoundscape !== "none" && onSelectAudioMixMode ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Audio blend: ${getAudioMixLabel(audioMixMode)}. Tap to switch`}
              onPress={() =>
                onSelectAudioMixMode(getNextAudioMixMode(audioMixMode))
              }
              style={({ pressed }) => [
                styles.mutePill,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.mutePillText}>
                Mix: {getAudioMixLabel(audioMixMode, true)}
              </Text>
            </Pressable>
          ) : null}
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
  completionRoot: {
    flex: 1,
    gap: AppSpacing.sm,
    paddingHorizontal: AppSpacing.lg,
    paddingTop: AppSpacing.lg,
    paddingBottom: AppSpacing.lg,
  },
  completionTopBar: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  completionRhythm: {
    ...AppTypography.label,
    flexShrink: 1,
  },
  completionClose: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  completionScrollContent: {
    gap: AppSpacing.lg,
    alignItems: "stretch",
    paddingBottom: AppSpacing.xs,
  },
  completionHero: {
    alignItems: "center",
    gap: AppSpacing.xs,
  },
  completionMark: {
    width: 64,
    height: 64,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  completionTitle: {
    ...AppTypography.hero,
    textAlign: "center",
  },
  completionSubtitle: {
    ...AppTypography.body,
    textAlign: "center",
  },
  completionQuote: {
    ...AppTypography.body,
    maxWidth: 320,
    textAlign: "center",
  },
  completionActions: {
    flexDirection: "row",
    gap: AppSpacing.sm,
  },
  completionActionButton: {
    flex: 1,
  },
  completionSummaryCard: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  completionMetric: {
    flex: 1,
    alignItems: "center",
    gap: AppSpacing.xs,
  },
  completionMetricLabel: {
    ...AppTypography.label,
    textAlign: "center",
  },
  completionMetricValue: {
    ...AppTypography.title,
    fontVariant: ["tabular-nums"],
  },
  completionMetricDivider: {
    width: StyleSheet.hairlineWidth,
    marginHorizontal: AppSpacing.sm,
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
  checkInCard: {
    gap: AppSpacing.sm,
  },
  checkInMoodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: AppSpacing.xs,
    marginTop: AppSpacing.xs,
  },
  checkInMoodItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  checkInMoodCircle: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  checkInMoodLabel: {
    ...AppTypography.label,
    fontSize: 11,
  },
  shiftBanner: {
    borderRadius: AppRadii.md,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
  shiftText: {
    ...AppTypography.label,
    textAlign: "center",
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
