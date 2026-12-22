import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { SecondaryButton } from '@/components/common/Buttons';
import { CalmCard } from '@/components/common/CalmCard';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorStateView } from '@/components/common/StateViews';
import { ReminderSettingsCard } from '@/features/settings/ReminderSettingsCard';
import {
  AUDIO_MIX_MODES,
  getRecommendedMixModeForSoundscape,
} from '@/hooks/audioMix';
import {
  AMBIENT_SOUNDSCAPES,
  getAmbientSoundscapeLabel,
  useAmbientPreview,
} from '@/hooks/use-ambient-soundscape';
import { useAppTheme } from '@/hooks/use-app-theme';
import { clearAllLocalData, exportLocalData } from '@/services/export.service';
import type { AmbientSoundscapeId, AudioMixMode } from '@/storage/models';
import { usePreferencesStore } from '@/stores/preferences.store';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

const DURATION_OPTIONS = [1, 3, 5, 10] as const;
const DAILY_GOAL_OPTIONS = [0, 3, 5, 10] as const;

export default function SettingsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const preferences = usePreferencesStore((s) => s.preferences);
  const updatePreferences = usePreferencesStore((s) => s.updatePreferences);
  const error = usePreferencesStore((s) => s.error);

  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const ambientSoundscape = preferences.ambientSoundscape ?? 'rain';
  const audioMixMode: AudioMixMode =
    preferences.audioMixMode ??
    getRecommendedMixModeForSoundscape(ambientSoundscape);
  const {
    previewSoundscape,
    togglePlayPause,
    pausePreview,
    isPlaying: isPreviewPlaying,
    progress: previewProgress,
    elapsedSeconds: previewElapsedSeconds,
    durationSeconds: previewDurationSeconds,
  } = useAmbientPreview();

  useFocusEffect(
    useCallback(() => {
      return () => {
        pausePreview();
      };
    }, [pausePreview])
  );

  const handleSelectAmbientSoundscape = (id: AmbientSoundscapeId) => {
    previewSoundscape(id);
    if (id === 'drone') {
      void updatePreferences({
        ambientSoundscape: id,
        audioMixMode: 'ambient-only',
      });
    } else if (id === 'none') {
      void updatePreferences({ ambientSoundscape: id });
    } else if (audioMixMode === 'cues-only') {
      void updatePreferences({
        ambientSoundscape: id,
        audioMixMode: 'balanced',
      });
    } else {
      void updatePreferences({ ambientSoundscape: id });
    }
  };

  const handleExport = async () => {
    setDataMessage(null);
    const result = await exportLocalData();
    if (result.ok) {
      setDataMessage('Local data export is ready.');
    } else if (!result.cancelled && result.error) {
      setDataMessage(result.error);
    }
  };

  const executeClearData = async () => {
    setConfirmingClear(false);
    const result = await clearAllLocalData();
    if (!result.ok) {
      setDataMessage(result.error ?? 'Failed to clear local data.');
      return;
    }
    router.replace('/onboarding');
  };

  const handleRequestClear = () => {
    if (Platform.OS === 'web') {
      setConfirmingClear(true);
      return;
    }
    Alert.alert(
      'Clear all local data?',
      'This permanently removes your preferences, favourites, reminders, onboarding state, and session history from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear data',
          style: 'destructive',
          onPress: () => void executeClearData(),
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>
          PREFERENCES
        </Text>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
      </View>

      {error ? <ErrorStateView message={error} /> : null}

      <CalmCard>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Sound cues
            </Text>
            <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
              Soft chime cues for inhale, hold, and exhale transitions.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Toggle sound cues"
            value={preferences.soundEnabled}
            onValueChange={(value) =>
              void updatePreferences({ soundEnabled: value })
            }
            trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
            thumbColor={
              preferences.soundEnabled ? theme.accentText : theme.textSecondary
            }
          />
        </View>
      </CalmCard>

      <CalmCard>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Haptic cues
            </Text>
            <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
              Gentle vibration when a breathing phase changes.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Toggle haptic cues"
            value={preferences.hapticsEnabled}
            onValueChange={(value) =>
              void updatePreferences({ hapticsEnabled: value })
            }
            trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
            thumbColor={
              preferences.hapticsEnabled
                ? theme.accentText
                : theme.textSecondary
            }
          />
        </View>
      </CalmCard>

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Default ambient sound
        </Text>
        <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
          Background soundscape played during guided breathing sessions.
        </Text>
        <View style={styles.wrapChipsRow}>
          {AMBIENT_SOUNDSCAPES.map((item) => {
            const selected = ambientSoundscape === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Default ambient sound: ${item.label}`}
                accessibilityState={{ selected }}
                onPress={() => handleSelectAmbientSoundscape(item.id)}
                style={[
                  styles.wrapChip,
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
                    styles.chipLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {ambientSoundscape !== 'none' ? (
          <View
            style={[
              styles.miniPlayer,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isPreviewPlaying
                  ? `Pause ${getAmbientSoundscapeLabel(ambientSoundscape)} preview`
                  : `Play ${getAmbientSoundscapeLabel(ambientSoundscape)} preview`
              }
              onPress={() => togglePlayPause(ambientSoundscape)}
              style={[
                styles.miniPlayButton,
                { backgroundColor: theme.accent },
              ]}
            >
              <SymbolView
                name={
                  isPreviewPlaying
                    ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                    : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                }
                tintColor={theme.accentText}
                size={16}
              />
            </Pressable>
            <View style={styles.miniPlayerBody}>
              <View style={styles.miniPlayerMeta}>
                <Text style={[styles.miniPlayerTitle, { color: theme.text }]}>
                  {getAmbientSoundscapeLabel(ambientSoundscape)} preview
                </Text>
                <Text
                  style={[
                    styles.miniPlayerTime,
                    { color: theme.textSecondary },
                  ]}
                >
                  0:{String(previewElapsedSeconds).padStart(2, '0')} / 0:
                  {String(previewDurationSeconds).padStart(2, '0')}
                </Text>
              </View>
              <View
                style={[
                  styles.miniProgressTrack,
                  { backgroundColor: theme.surfaceMuted },
                ]}
              >
                <View
                  style={[
                    styles.miniProgressFill,
                    {
                      width: `${Math.round(previewProgress * 100)}%`,
                      backgroundColor: theme.accent,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        ) : null}
      </CalmCard>

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Default audio blend
        </Text>
        <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
          {AUDIO_MIX_MODES.find((m) => m.id === audioMixMode)?.description}
        </Text>
        <View style={styles.wrapChipsRow}>
          {AUDIO_MIX_MODES.map((mode) => {
            const selected = audioMixMode === mode.id;
            return (
              <Pressable
                key={mode.id}
                accessibilityRole="button"
                accessibilityLabel={`Default audio blend: ${mode.label}`}
                accessibilityState={{ selected }}
                onPress={() =>
                  void updatePreferences({ audioMixMode: mode.id })
                }
                style={[
                  styles.wrapChip,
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
                    styles.chipLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {mode.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </CalmCard>

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Default session duration
        </Text>
        <View style={styles.chipsRow}>
          {DURATION_OPTIONS.map((minutes) => {
            const selected = preferences.defaultDurationMinutes === minutes;
            return (
              <Pressable
                key={minutes}
                accessibilityRole="button"
                accessibilityLabel={`Default duration: ${minutes} minutes`}
                accessibilityState={{ selected }}
                onPress={() =>
                  void updatePreferences({ defaultDurationMinutes: minutes })
                }
                style={[
                  styles.chip,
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
                    styles.chipLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {minutes}m
                </Text>
              </Pressable>
            );
          })}
        </View>
      </CalmCard>

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Daily habit target
        </Text>
        <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
          An optional personal habit target, never a requirement.
        </Text>
        <View style={styles.chipsRow}>
          {DAILY_GOAL_OPTIONS.map((minutes) => {
            const selected = preferences.dailyGoalMinutes === minutes;
            const label = minutes === 0 ? 'Off' : `${minutes}m`;
            return (
              <Pressable
                key={minutes}
                accessibilityRole="button"
                accessibilityLabel={
                  minutes === 0
                    ? 'Turn off daily habit target'
                    : `Daily target: ${minutes} minutes`
                }
                accessibilityState={{ selected }}
                onPress={() =>
                  void updatePreferences({ dailyGoalMinutes: minutes })
                }
                style={[
                  styles.chip,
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
                    styles.chipLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </CalmCard>

      <ReminderSettingsCard />

      <CalmCard>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Privacy & local data
        </Text>
        <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
          Keep Breathing has no account system and no backend server. Your
          preferences, favourites, reminders, and session history are stored
          only on this device. Uninstalling the app or clearing app data may
          permanently remove local records.
        </Text>

        <View style={styles.dataActions}>
          <SecondaryButton
            label="Export local data (JSON)"
            accessibilityLabel="Export local app data as JSON"
            onPress={() => void handleExport()}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all local app data"
            onPress={handleRequestClear}
            style={[
              styles.dangerButton,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: theme.danger,
              },
            ]}
          >
            <Text style={[styles.dangerLabel, { color: theme.danger }]}>
              Clear all local data
            </Text>
          </Pressable>
        </View>

        {confirmingClear ? (
          <View style={styles.confirmBox}>
            <Text style={[styles.sectionBody, { color: theme.danger }]}>
              Confirm clearing all local preferences, favourites, reminders, and
              history?
            </Text>
            <View style={styles.chipsRow}>
              <SecondaryButton
                label="Cancel"
                onPress={() => setConfirmingClear(false)}
              />
              <SecondaryButton
                label="Confirm clear"
                onPress={() => void executeClearData()}
              />
            </View>
          </View>
        ) : null}

        {dataMessage ? (
          <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
            {dataMessage}
          </Text>
        ) : null}
      </CalmCard>

      <Text style={[styles.versionText, { color: theme.textMuted }]}>
        Keep Breathing v{appVersion} · Offline-first
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: AppSpacing.xs,
  },
  eyebrow: {
    ...AppTypography.label,
    letterSpacing: 1.2,
  },
  title: {
    ...AppTypography.hero,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  sectionBody: {
    ...AppTypography.caption,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: AppSpacing.md,
  },
  switchText: {
    flex: 1,
    gap: AppSpacing.xs,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
  wrapChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
  wrapChip: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: AppSpacing.md,
  },
  chip: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: AppSpacing.sm,
  },
  chipLabel: {
    ...AppTypography.label,
  },
  dataActions: {
    gap: AppSpacing.sm,
    marginTop: AppSpacing.xs,
  },
  dangerButton: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: AppSpacing.xl,
  },
  dangerLabel: {
    ...AppTypography.bodyMedium,
    fontWeight: '600',
  },
  confirmBox: {
    gap: AppSpacing.sm,
    marginTop: AppSpacing.sm,
  },
  versionText: {
    ...AppTypography.caption,
    textAlign: 'center',
  },
  miniPlayer: {
    marginTop: AppSpacing.xs,
    borderRadius: AppRadii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: AppSpacing.sm,
  },
  miniPlayButton: {
    width: 36,
    height: 36,
    borderRadius: AppRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPlayerBody: {
    flex: 1,
    gap: 6,
  },
  miniPlayerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniPlayerTitle: {
    ...AppTypography.label,
    fontSize: 13,
  },
  miniPlayerTime: {
    ...AppTypography.caption,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  miniProgressTrack: {
    height: 4,
    width: '100%',
    borderRadius: AppRadii.pill,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: AppRadii.pill,
  },
});
