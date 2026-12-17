import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { EmptyStateView } from '@/components/common/StateViews';
import { GuidedSessionView } from '@/features/guided-session/GuidedSessionView';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  useSessionCues,
  useSessionLifecycleSounds,
} from '@/hooks/use-session-cues';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useSessionStore } from '@/stores/session.store';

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
  const { slug, minutes } = useLocalSearchParams<{
    slug: string;
    minutes?: string;
  }>();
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
  const updatePreferences = usePreferencesStore((s) => s.updatePreferences);
  const [customMinutes, setCustomMinutes] = useState<number | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);

  const snapshot = useSessionStore((s) => s.snapshot);
  const persistenceError = useSessionStore((s) => s.persistenceError);
  const startSession = useSessionStore((s) => s.startSession);
  const pauseSession = useSessionStore((s) => s.pauseSession);
  const resumeSession = useSessionStore((s) => s.resumeSession);
  const skipHold = useSessionStore((s) => s.skipHold);
  const endSession = useSessionStore((s) => s.endSession);
  const refreshTick = useSessionStore((s) => s.refreshTick);
  const handleAppStateChange = useSessionStore((s) => s.handleAppStateChange);
  const closeSession = useSessionStore((s) => s.closeSession);

  useSessionCues(snapshot);
  useSessionLifecycleSounds(snapshot, countdownSeconds);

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
    if (countdownSeconds === null || !technique) {
      return;
    }
    const timer = setTimeout(() => {
      if (countdownSeconds <= 1) {
        setCountdownSeconds(null);
        void startSession(technique, plannedMinutes);
        return;
      }
      setCountdownSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [countdownSeconds, plannedMinutes, startSession, technique]);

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
          countdownSeconds={countdownSeconds}
          persistenceError={persistenceError}
          onBegin={handleBegin}
          onCancelCountdown={handleCancelCountdown}
          onPause={pauseSession}
          onResume={resumeSession}
          onSkipHold={skipHold}
          onEnd={handleEnd}
          onClose={handleClose}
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
