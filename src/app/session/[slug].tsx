import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { EmptyStateView } from '@/components/common/StateViews';
import { GuidedSessionView } from '@/features/guided-session/GuidedSessionView';
import { getRecommendedMixModeForSoundscape } from '@/hooks/audioMix';
import { useAmbientSoundscape } from '@/hooks/use-ambient-soundscape';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  useSessionCues,
  useSessionLifecycleSounds,
} from '@/hooks/use-session-cues';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import type {
  AmbientSoundscapeId,
  AudioMixMode,
  MoodFeel,
} from '@/storage/models';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useSessionStore } from '@/stores/session.store';

const VALID_MOODS: readonly MoodFeel[] = [
  'Calm',
  'Stressed',
  'Tired',
  'Focused',
  'Anxious',
];

function parseMoodParam(value: string | undefined): MoodFeel | undefined {
  if (!value) return undefined;
  return VALID_MOODS.includes(value as MoodFeel)
    ? (value as MoodFeel)
    : undefined;
}

function resolveMinutes(
  minutesParam: string | undefined,
  allowedMinutes: number[],
  fallbackDefault: number
): number {
  const parsed = minutesParam ? Number(minutesParam) : Number.NaN;
  if (Number.isFinite(parsed) && allowedMinutes.includes(parsed)) {
    return parsed;
  }
  if (allowedMinutes.includes(fallbackDefault)) {
    return fallbackDefault;
  }
  return allowedMinutes[0] ?? 3;
}

export default function GuidedSessionScreen() {
  const { slug, minutes, moodBefore: moodBeforeParam, quickStart, programId, programDay: programDayParam } =
    useLocalSearchParams<{
      slug: string;
      minutes?: string;
      moodBefore?: string;
      quickStart?: string;
      programId?: string;
      programDay?: string;
    }>();
  const moodBefore = parseMoodParam(moodBeforeParam);
  const parsedProgramDay = programDayParam ? Number(programDayParam) : NaN;
  const programDay =
    Number.isInteger(parsedProgramDay) && parsedProgramDay > 0
      ? parsedProgramDay
      : undefined;
  const router = useRouter();
  const theme = useAppTheme();

  const defaultMinutes = usePreferencesStore(
    (s) => s.preferences.defaultDurationMinutes
  );
  const hapticsEnabled = usePreferencesStore(
    (s) => s.preferences.hapticsEnabled
  );
  const soundEnabled = usePreferencesStore(
    (s) => s.preferences.soundEnabled
  );
  const ambientSoundscape = usePreferencesStore(
    (s) => s.preferences.ambientSoundscape ?? 'rain'
  );
  const storedAudioMixMode = usePreferencesStore(
    (s) => s.preferences.audioMixMode
  );
  const audioMixMode: AudioMixMode =
    storedAudioMixMode ??
    getRecommendedMixModeForSoundscape(ambientSoundscape);
  const updatePreferences = usePreferencesStore((s) => s.updatePreferences);
  const [customMinutes, setCustomMinutes] = useState<number | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [moodAfter, setMoodAfter] = useState<MoodFeel | null>(null);
  const quickStartedRef = useRef(false);

  const snapshot = useSessionStore((s) => s.snapshot);
  const persistenceError = useSessionStore((s) => s.persistenceError);
  const startSession = useSessionStore((s) => s.startSession);
  const pauseSession = useSessionStore((s) => s.pauseSession);
  const resumeSession = useSessionStore((s) => s.resumeSession);
  const skipHold = useSessionStore((s) => s.skipHold);
  const endSession = useSessionStore((s) => s.endSession);
  const recordMoodAfter = useSessionStore((s) => s.recordMoodAfter);
  const refreshTick = useSessionStore((s) => s.refreshTick);
  const handleAppStateChange = useSessionStore((s) => s.handleAppStateChange);
  const closeSession = useSessionStore((s) => s.closeSession);

  useSessionCues(snapshot, {
    mixMode: audioMixMode,
    hasAmbient: ambientSoundscape !== 'none',
  });
  useSessionLifecycleSounds(snapshot, countdownSeconds);
  useAmbientSoundscape(ambientSoundscape, snapshot, audioMixMode, soundEnabled);

  const handleSelectAmbientSoundscape = useCallback(
    (id: AmbientSoundscapeId) => {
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
    },
    [audioMixMode, updatePreferences]
  );

  const technique = slug
    ? techniqueCatalogService.getTechniqueBySlug(slug)
    : undefined;

  useEffect(() => {
    const appStateSub = AppState.addEventListener(
      'change',
      (nextAppState) => {
        if (nextAppState !== 'active') {
          setCountdownSeconds(null);
        }
        handleAppStateChange(nextAppState);
      }
    );
    return () => {
      appStateSub.remove();
    };
  }, [handleAppStateChange]);

  const status = snapshot?.status;
  useEffect(() => {
    if (status !== 'running') {
      return;
    }
    let rafId = 0;
    let lastTickMs = 0;
    const MIN_FRAME_INTERVAL_MS = 33;

    const loop = (timestamp: number) => {
      if (timestamp - lastTickMs >= MIN_FRAME_INTERVAL_MS) {
        lastTickMs = timestamp;
        refreshTick();
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [refreshTick, status]);

  useEffect(() => {
    return () => {
      closeSession();
    };
  }, [closeSession]);

  const initialMinutes = resolveMinutes(
    minutes,
    technique ? technique.estimatedMinutes : [3],
    defaultMinutes
  );
  const plannedMinutes = customMinutes ?? initialMinutes;

  useEffect(() => {
    if (
      quickStart !== '1' ||
      !technique ||
      quickStartedRef.current ||
      snapshot
    ) {
      return;
    }
    quickStartedRef.current = true;
    void startSession(technique, plannedMinutes, {
      moodBefore,
      programId,
      programDay,
    });
  }, [
    moodBefore,
    plannedMinutes,
    programDay,
    programId,
    quickStart,
    snapshot,
    startSession,
    technique,
  ]);

  useEffect(() => {
    if (countdownSeconds === null || !technique) {
      return;
    }
    const timer = setTimeout(() => {
      if (countdownSeconds <= 1) {
        setCountdownSeconds(null);
        void startSession(technique, plannedMinutes, {
          moodBefore,
          programId,
          programDay,
        });
        return;
      }
      setCountdownSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [
    countdownSeconds,
    moodBefore,
    plannedMinutes,
    programDay,
    programId,
    startSession,
    technique,
  ]);

  const handleSelectMoodAfter = useCallback(
    (mood: MoodFeel) => {
      setMoodAfter(mood);
      void recordMoodAfter(mood);
    },
    [recordMoodAfter]
  );

  const handleBegin = useCallback(() => {
    if (!technique || countdownSeconds !== null) return;
    setCountdownSeconds(3);
  }, [countdownSeconds, technique]);

  const handleCancelCountdown = useCallback(() => {
    setCountdownSeconds(null);
  }, []);

  const handleEnd = useCallback(() => {
    void endSession();
  }, [endSession]);

  const handleClose = useCallback(() => {
    setCountdownSeconds(null);
    closeSession();
    router.back();
  }, [closeSession, router]);

  if (!technique) {
    return (
      <ScreenContainer>
        <EmptyStateView
          title="Technique not found"
          description="We could not find that breathing technique in the local catalogue."
          actionLabel="Back to Explore"
          onAction={() => router.replace('/(tabs)/explore')}
        />
      </ScreenContainer>
    );
  }

  const isImmersiveActive =
    snapshot?.status === 'running' ||
    snapshot?.status === 'paused' ||
    countdownSeconds !== null;

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[
        styles.safeArea,
        { backgroundColor: isImmersiveActive ? '#1E1510' : theme.background },
      ]}
    >
      {isImmersiveActive ? <StatusBar style="light" /> : null}
      <View style={styles.fill}>
        <GuidedSessionView
          technique={technique}
          plannedMinutes={plannedMinutes}
          snapshot={snapshot}
          hapticsEnabled={hapticsEnabled}
          soundEnabled={soundEnabled}
          ambientSoundscape={ambientSoundscape}
          audioMixMode={audioMixMode}
          countdownSeconds={countdownSeconds}
          persistenceError={persistenceError}
          moodBefore={moodBefore ?? null}
          moodAfter={moodAfter}
          onSelectMoodAfter={handleSelectMoodAfter}
          onSelectAmbientSoundscape={handleSelectAmbientSoundscape}
          onSelectAudioMixMode={(mode) =>
            void updatePreferences({ audioMixMode: mode })
          }
          onBegin={handleBegin}
          onCancelCountdown={handleCancelCountdown}
          onPause={pauseSession}
          onResume={resumeSession}
          onSkipHold={skipHold}
          onEnd={handleEnd}
          onClose={handleClose}
          onViewRewards={() => {
            closeSession();
            router.replace('/(tabs)/progress');
          }}
          onToggleHaptics={(enabled) =>
            void updatePreferences({ hapticsEnabled: enabled })
          }
          onToggleSound={(enabled) =>
            void updatePreferences({ soundEnabled: enabled })
          }
          onChangeMinutes={setCustomMinutes}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
});
