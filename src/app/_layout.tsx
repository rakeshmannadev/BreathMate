import {
  DarkTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorStateView, LoadingStateView } from '@/components/common/StateViews';
import { useAppBootstrap } from '@/hooks/use-app-bootstrap';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useOnboardingStore } from '@/stores/onboarding.store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const bootstrap = useAppBootstrap();
  const theme = useAppTheme();
  const onboardingCompleted = useOnboardingStore((s) => s.onboarding.completed);
  const onboardingHydrated = useOnboardingStore((s) => s.hydrated);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (bootstrap.status !== 'loading') {
      void SplashScreen.hideAsync();
    }
  }, [bootstrap.status]);

  useEffect(() => {
    if (bootstrap.status !== 'ready' || !onboardingHydrated) {
      return;
    }

    const inOnboarding = segments[0] === 'onboarding';
    if (!onboardingCompleted && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboardingCompleted && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [bootstrap.status, onboardingCompleted, onboardingHydrated, router, segments]);

  const navigationTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: theme.accent,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      notification: theme.accent,
    },
  };

  if (bootstrap.status === 'loading') {
    return (
      <ThemeProvider value={navigationTheme}>
        <LoadingStateView />
      </ThemeProvider>
    );
  }

  if (bootstrap.status === 'error') {
    return (
      <ThemeProvider value={navigationTheme}>
        <ScreenContainer>
          <ErrorStateView
            title="Unable to open local storage"
            message={
              bootstrap.error ??
              'Your local app data could not be loaded safely.'
            }
            onRetry={bootstrap.retry}
          />
        </ScreenContainer>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.surface },
          headerTintColor: theme.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="techniques/[slug]"
          options={{ title: 'Technique Details' }}
        />
        <Stack.Screen
          name="session/[slug]"
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack>
    </ThemeProvider>
  );
}
