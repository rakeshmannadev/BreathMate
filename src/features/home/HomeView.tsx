import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "@/components/common/Buttons";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { ErrorStateView } from "@/components/common/StateViews";
import { MochiCompanion } from "@/components/companion/MochiCompanion";
import type { BreathingTechnique } from "@/domain/breathing/types";
import {
    calculateSparksFromSessions,
    getMochiDailyWhisper,
    getUnlockedSanctuaryItems,
} from "@/domain/companion/companion";
import { calculateProgressSummary } from "@/domain/progress/streaks";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { BreathingSessionRecord, MoodFeel } from "@/storage/models";
import {
    AppRadii,
    AppSpacing,
    AppTypography,
    MIN_TOUCH_TARGET,
} from "@/theme/tokens";
import {
    getDailyRitualLabel,
    pickRecommendedTechnique,
    pickTechniqueForMood,
} from "./homeHelpers";

const CATEGORY_LABELS: Record<BreathingTechnique["category"], string> = {
  beginner: "Relaxation",
  relaxation: "Stress relief",
  "wind-down": "Wind Down",
  focus: "Focus & energy",
};

export interface HomeViewProps {
  sessions: readonly BreathingSessionRecord[];
  techniques: readonly BreathingTechnique[];
  favoriteTechniques: readonly BreathingTechnique[];
  dailyGoalMinutes: number;
  defaultDurationMinutes: number;
  todayKey: string;
  currentHour: number;
  userName?: string;
  userAge?: number;
  initialMood?: MoodFeel;
  catalogError?: string | null;
  onStartSession: (
    slug: string,
    minutes: number,
    options?: { moodBefore?: MoodFeel; quickStart?: boolean },
  ) => void;
  onOpenTechnique: (slug: string) => void;
  onToggleFavorite: (techniqueId: string) => void;
  onOpenProgress: () => void;
  onOpenExplore: () => void;
}

export function HomeView({
  sessions,
  techniques,
  favoriteTechniques,
  dailyGoalMinutes,
  defaultDurationMinutes,
  todayKey,
  currentHour,
  userName,
  initialMood,
  catalogError,
  onStartSession,
  onOpenTechnique,
  onToggleFavorite,
  onOpenProgress,
  onOpenExplore,
}: HomeViewProps) {
  const theme = useAppTheme();
  const [moodOverride, setMoodOverride] = useState<MoodFeel | null>(null);
  const selectedMood = moodOverride ?? initialMood ?? "Stressed";

  const summary = calculateProgressSummary(sessions, todayKey);
  const dailyGoalSeconds = dailyGoalMinutes > 0 ? dailyGoalMinutes * 60 : 0;
  const dailyGoalRatio =
    dailyGoalSeconds > 0
      ? Math.min(1, summary.todayCompletedSeconds / dailyGoalSeconds)
      : 0;
  const dailyGoalMet =
    dailyGoalSeconds > 0 && summary.todayCompletedSeconds >= dailyGoalSeconds;
  const ritualLabel = getDailyRitualLabel(currentHour);
  const sparks = calculateSparksFromSessions(sessions);
  const unlockedSanctuary = getUnlockedSanctuaryItems(sparks);
  const latestSanctuaryItem = unlockedSanctuary[unlockedSanctuary.length - 1];
  const mochiWhisper = getMochiDailyWhisper({
    mood: selectedMood,
    currentHour,
    currentStreak: summary.currentStreak,
    todayCompletedSeconds: summary.todayCompletedSeconds,
    lastSession: sessions[0],
  });
  const recommendedPick = pickRecommendedTechnique(
    techniques,
    sessions,
    currentHour,
  );

  const trimmedName = userName?.trim();
  const greetingText = trimmedName ? `Hello, ${trimmedName}!` : "Hello!";
  const avatarInitial = trimmedName ? trimmedName.charAt(0).toUpperCase() : "M";

  const moodPick = pickTechniqueForMood(techniques, selectedMood);
  const featuredTechnique = moodPick?.technique ?? recommendedPick?.technique;
  const featuredMinutes = featuredTechnique
    ? featuredTechnique.estimatedMinutes.includes(defaultDurationMinutes)
      ? defaultDurationMinutes
      : (featuredTechnique.estimatedMinutes[0] ?? 3)
    : defaultDurationMinutes;
  const cycleDurationSeconds = featuredTechnique
    ? featuredTechnique.cycle.phases.reduce(
        (total, phase) => total + phase.durationSeconds,
        0,
      )
    : 0;
  const guidedCycles =
    cycleDurationSeconds > 0
      ? Math.max(1, Math.round((featuredMinutes * 60) / cycleDurationSeconds))
      : 6;
  const [catalogFilter, setCatalogFilter] = useState<
    "all" | "stress" | "focus"
  >("all");

  const filteredTechniques = useMemo(() => {
    if (catalogFilter === "all") return techniques;
    if (catalogFilter === "stress") {
      return techniques.filter(
        (technique) =>
          technique.category === "relaxation" ||
          technique.category === "wind-down" ||
          technique.category === "beginner",
      );
    }
    return techniques.filter((technique) => technique.category === "focus");
  }, [catalogFilter, techniques]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.hello, { color: theme.textSecondary }]}>
            {greetingText}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            How do you feel today?
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={onOpenProgress}
            style={[
              styles.headerButton,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: "bell",
                android: "notifications",
                web: "notifications",
              }}
              tintColor={theme.text}
              size={20}
            />
            <View style={styles.notificationDot} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open progress"
            onPress={onOpenProgress}
            style={[
              styles.avatar,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.avatarText, { color: theme.text }]}>
              {avatarInitial}
            </Text>
          </Pressable>
        </View>
      </View>

      {catalogError ? (
        <ErrorStateView title="Catalogue unavailable" message={catalogError} />
      ) : null}

      <View style={styles.moodRow} accessibilityRole="toolbar">
        {(
          [
            ["Calm", "sentiment_satisfied", "face.smiling"],
            ["Stressed", "sentiment_stressed", "exclamationmark.circle"],
            ["Tired", "bedtime", "moon.zzz"],
            ["Focused", "target", "target"],
            ["Anxious", "pulse_alert", "bolt.heart"],
          ] as const
        ).map(([mood, icon, iosIcon]) => {
          const selected = selectedMood === mood;
          return (
            <Pressable
              key={mood}
              accessibilityRole="button"
              accessibilityLabel={mood}
              accessibilityState={{ selected }}
              onPress={() => setMoodOverride(mood)}
              style={styles.moodButton}
            >
              <View
                style={[
                  styles.moodCircle,
                  {
                    backgroundColor: selected ? "#FFFFFF" : theme.surface,
                    borderColor: selected ? "#FFFFFF" : theme.border,
                  },
                ]}
              >
                <SymbolView
                  name={{ ios: iosIcon, android: icon, web: icon }}
                  tintColor={selected ? "#161317" : theme.textSecondary}
                  size={20}
                />
              </View>
              <Text
                style={[
                  styles.moodLabel,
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

      <View style={styles.mochiRow}>
        <MochiCompanion
          mood={selectedMood}
          sparks={sparks}
          size={64}
          backgroundColor={theme.surface}
        />
        <View style={styles.mochiTextCol}>
          <Text style={[styles.mochiNote, { color: theme.textSecondary }]}>
            Mochi says: &quot;{mochiWhisper}&quot;
          </Text>
          <Text style={[styles.mochiSparks, { color: theme.textMuted }]}>
            {sparks} Calm Sparks
            {latestSanctuaryItem ? ` · ${latestSanctuaryItem.label}` : ""}
          </Text>
        </View>
      </View>

      {featuredTechnique ? (
        <View
          style={[
            styles.featuredCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.featuredHeader}>
            <View style={styles.featuredCopy}>
              <Text style={[styles.ritualEyebrow, { color: theme.accent }]}>
                {ritualLabel.toUpperCase()}
              </Text>
              <Text style={[styles.featuredTitle, { color: theme.text }]}>
                {featuredTechnique.name}
              </Text>
              <Text
                style={[styles.featuredReason, { color: theme.textSecondary }]}
              >
                Recommended for {selectedMood}
              </Text>
            </View>
            <View
              style={[
                styles.cadencePill,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.cadenceText, { color: theme.accent }]}>
                {featuredTechnique.slug === "four-seven-eight"
                  ? "4 · 7 · 8"
                  : featuredTechnique.cycle.phases
                      .map((phase) => phase.durationSeconds)
                      .join(" · ")}
              </Text>
            </View>
          </View>

          <View style={styles.featuredMetric}>
            <View>
              <Text style={[styles.featuredMinutes, { color: theme.text }]}>
                {featuredMinutes} min
              </Text>
              <Text
                style={[styles.featuredCycles, { color: theme.textSecondary }]}
              >
                {guidedCycles} guided cycles with Mochi
              </Text>
            </View>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Daily practice progress"
              accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round(dailyGoalRatio * 100),
              }}
              style={styles.cadenceArc}
            >
              <View
                style={[
                  styles.cadenceArcTrack,
                  {
                    borderTopColor:
                      dailyGoalRatio > 0 ? theme.accent : theme.surfaceMuted,
                    borderRightColor:
                      dailyGoalRatio >= 0.25
                        ? theme.accent
                        : theme.surfaceMuted,
                    borderBottomColor:
                      dailyGoalRatio >= 0.5 ? theme.accent : theme.surfaceMuted,
                    borderLeftColor:
                      dailyGoalRatio >= 0.75
                        ? theme.accent
                        : theme.surfaceMuted,
                  },
                ]}
              >
                <Text style={[styles.cadenceArcValue, { color: theme.text }]}>
                  {Math.floor(summary.todayCompletedSeconds / 60)} /{" "}
                  {dailyGoalMinutes}
                </Text>
                <Text
                  style={[
                    styles.cadenceArcUnit,
                    { color: theme.textSecondary },
                  ]}
                >
                  min
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.featuredActions}>
            <PrimaryButton
              label="Begin session"
              style={styles.beginButton}
              onPress={() =>
                onStartSession(featuredTechnique.slug, featuredMinutes, {
                  moodBefore: selectedMood,
                })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Streak, ${summary.currentStreak} days`}
              onPress={onOpenProgress}
              style={[
                styles.streakButton,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.streakText, { color: theme.text }]}>
                Streak · {summary.currentStreak}d
              </Text>
            </Pressable>
          </View>

          {dailyGoalMinutes > 0 ? (
            <View style={styles.dailyGoalBlock}>
              <View style={styles.dailyGoalMeta}>
                <Text
                  style={[
                    styles.dailyGoalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  {dailyGoalMet
                    ? "Daily goal met"
                    : `${Math.floor(summary.todayCompletedSeconds / 60)} / ${dailyGoalMinutes} min today`}
                </Text>
                <Text
                  style={[styles.dailyGoalLabel, { color: theme.textMuted }]}
                >
                  {summary.weeklyActiveDays}/7 days this week
                  {summary.restDayTokens > 0
                    ? ` · ${summary.restDayTokens} rest shield`
                    : ""}
                </Text>
              </View>
              <View
                style={[
                  styles.dailyGoalTrack,
                  { backgroundColor: theme.surfaceMuted },
                ]}
              >
                <View
                  style={[
                    styles.dailyGoalFill,
                    {
                      width: `${Math.round(dailyGoalRatio * 100)}%`,
                      backgroundColor: theme.accent,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick 60s Calm reset"
        onPress={() =>
          onStartSession("extended-exhale", 1, {
            moodBefore: selectedMood,
            quickStart: true,
          })
        }
        style={[
          styles.quickCalmCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        <View
          style={[styles.quickCalmIcon, { backgroundColor: theme.accentSoft }]}
        >
          <SymbolView
            name={{ ios: "bolt.heart", android: "spa", web: "spa" }}
            tintColor={theme.accent}
            size={18}
          />
        </View>
        <View style={styles.catalogCopy}>
          <Text style={[styles.quickCalmTitle, { color: theme.text }]}>
            Need calm right now?
          </Text>
          <Text
            style={[styles.catalogItemMeta, { color: theme.textSecondary }]}
          >
            1-tap · 60s Extended Exhale · starts immediately
          </Text>
        </View>
        <SymbolView
          name={{
            ios: "chevron.right",
            android: "chevron_right",
            web: "chevron_right",
          }}
          tintColor={theme.textSecondary}
          size={18}
        />
      </Pressable>

      {favoriteTechniques.length > 0 ? (
        <View style={styles.favoritesSection}>
          <Text style={[styles.catalogTitle, { color: theme.text }]}>
            Quick repeat
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filters}>
              {favoriteTechniques.map((fav) => (
                <Pressable
                  key={fav.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Quick start ${fav.name}`}
                  onPress={() =>
                    onStartSession(fav.slug, fav.estimatedMinutes[0] ?? 3, {
                      moodBefore: selectedMood,
                    })
                  }
                  style={[
                    styles.favChip,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.favChipTitle, { color: theme.text }]}>
                    {fav.name}
                  </Text>
                  <Text style={[styles.favChipMeta, { color: theme.accent }]}>
                    {fav.estimatedMinutes[0] ?? 3} min · Start
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.catalogSection}>
        <View style={styles.catalogHeader}>
          <Text style={[styles.catalogTitle, { color: theme.text }]}>
            Breathing catalog
          </Text>
          <Text style={[styles.catalogCount, { color: theme.textSecondary }]}>
            {techniques.length} techniques
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filters}>
            {[
              ["all", "All"],
              ["stress", "Stress relief"],
              ["focus", "Focus & energy"],
            ].map(([value, label]) => {
              const selected = catalogFilter === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() =>
                    setCatalogFilter(value as "all" | "stress" | "focus")
                  }
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selected ? "#FFFFFF" : theme.surface,
                      borderColor: selected ? "#FFFFFF" : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: selected ? "#161317" : theme.textSecondary,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.catalogList}>
          {filteredTechniques.map((technique) => (
            <Pressable
              key={technique.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${technique.name}`}
              onPress={() => onOpenTechnique(technique.slug)}
              style={[
                styles.catalogItem,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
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
                    ios:
                      technique.category === "focus"
                        ? "square.grid.2x2"
                        : "wind",
                    android:
                      technique.category === "focus" ? "grid_view" : "air",
                    web: technique.category === "focus" ? "grid_view" : "air",
                  }}
                  tintColor={
                    technique.category === "focus" ? "#6DD6E2" : theme.accent
                  }
                  size={20}
                />
              </View>
              <View style={styles.catalogCopy}>
                <Text style={[styles.catalogItemTitle, { color: theme.text }]}>
                  {technique.name}
                </Text>
                <Text
                  style={[
                    styles.catalogItemMeta,
                    { color: theme.textSecondary },
                  ]}
                >
                  {CATEGORY_LABELS[technique.category]} ·{" "}
                  {technique.estimatedMinutes[0] ?? 3} min
                </Text>
              </View>
              <SymbolView
                name={{
                  ios: "play.circle",
                  android: "play_circle",
                  web: "play_circle",
                }}
                tintColor={theme.textSecondary}
                size={24}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: AppSpacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: AppSpacing.sm,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#D9382E",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    ...AppTypography.title,
  },
  hello: {
    ...AppTypography.body,
  },
  title: {
    ...AppTypography.title,
  },
  moodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: AppSpacing.sm,
  },
  moodButton: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  moodCircle: {
    width: 48,
    height: 48,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  moodLabel: {
    ...AppTypography.label,
    fontSize: 12,
  },
  mochiRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: AppSpacing.md,
  },
  mochiAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  mochiFace: {
    color: "#FFB4AB",
    fontSize: 26,
    lineHeight: 30,
  },
  mochiTextCol: {
    flex: 1,
    gap: 2,
  },
  mochiNote: {
    ...AppTypography.body,
  },
  mochiSparks: {
    ...AppTypography.caption,
    fontSize: 12,
  },
  favoritesSection: {
    gap: AppSpacing.sm,
  },
  favChip: {
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.sm,
    gap: 2,
    minWidth: 150,
  },
  favChipTitle: {
    ...AppTypography.label,
  },
  favChipMeta: {
    ...AppTypography.caption,
    fontSize: 12,
  },
  featuredCard: {
    borderRadius: AppRadii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.lg,
    gap: AppSpacing.lg,
  },
  featuredHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: AppSpacing.sm,
  },
  featuredCopy: {
    flex: 1,
    gap: 4,
  },
  ritualEyebrow: {
    ...AppTypography.label,
    fontSize: 11,
    letterSpacing: 1.1,
  },
  featuredTitle: {
    ...AppTypography.title,
  },
  featuredReason: {
    ...AppTypography.label,
  },
  cadencePill: {
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.sm,
    paddingVertical: 4,
  },
  cadenceText: {
    ...AppTypography.label,
    fontVariant: ["tabular-nums"],
  },
  featuredMetric: {
    minHeight: 112,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  featuredMinutes: {
    ...AppTypography.hero,
  },
  featuredCycles: {
    ...AppTypography.body,
  },
  cadenceArc: {
    width: 112,
    height: 112,
    alignItems: "center",
    justifyContent: "center",
  },
  cadenceArcTrack: {
    width: 112,
    height: 112,
    borderWidth: 8,
    borderRadius: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  cadenceArcValue: {
    ...AppTypography.subtitle,
    fontSize: 18,
    lineHeight: 22,
    fontVariant: ["tabular-nums"],
  },
  cadenceArcUnit: {
    ...AppTypography.caption,
    fontSize: 11,
  },
  featuredActions: {
    flexDirection: "row",
    gap: AppSpacing.sm,
  },
  beginButton: {
    flex: 1,
  },
  streakButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  streakText: {
    ...AppTypography.label,
  },
  dailyGoalBlock: {
    gap: 6,
  },
  dailyGoalMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: AppSpacing.sm,
  },
  dailyGoalLabel: {
    ...AppTypography.caption,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  dailyGoalTrack: {
    height: 6,
    width: "100%",
    borderRadius: AppRadii.pill,
    overflow: "hidden",
  },
  dailyGoalFill: {
    height: "100%",
    borderRadius: AppRadii.pill,
  },
  quickCalmCard: {
    minHeight: 64,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: AppSpacing.md,
  },
  quickCalmIcon: {
    width: 38,
    height: 38,
    borderRadius: AppRadii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  quickCalmTitle: {
    ...AppTypography.subtitle,
    fontSize: 15,
  },
  catalogSection: {
    gap: AppSpacing.md,
  },
  catalogHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  catalogTitle: {
    ...AppTypography.subtitle,
  },
  catalogCount: {
    ...AppTypography.label,
  },
  filters: {
    flexDirection: "row",
    gap: AppSpacing.sm,
  },
  filterChip: {
    minHeight: 40,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  filterText: {
    ...AppTypography.label,
  },
  catalogList: {
    gap: AppSpacing.sm,
  },
  catalogItem: {
    minHeight: 76,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: AppSpacing.md,
  },
  catalogIcon: {
    width: 40,
    height: 40,
    borderRadius: AppRadii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  catalogCopy: {
    flex: 1,
    gap: 2,
  },
  catalogItemTitle: {
    ...AppTypography.subtitle,
    fontSize: 16,
  },
  catalogItemMeta: {
    ...AppTypography.label,
    fontSize: 12,
  },
});
