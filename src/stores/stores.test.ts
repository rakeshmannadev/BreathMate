import AsyncStorage from '@react-native-async-storage/async-storage';

import { useFavoritesStore } from '@/stores/favorites.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePreferencesStore } from '@/stores/preferences.store';

describe('Zustand hydration stores', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    usePreferencesStore.getState().resetInMemory();
    useFavoritesStore.getState().resetInMemory();
    useOnboardingStore.getState().resetInMemory();
  });

  it('hydrates default preferences and persists theme updates', async () => {
    await usePreferencesStore.getState().hydrate();
    expect(usePreferencesStore.getState().hydrated).toBe(true);
    expect(usePreferencesStore.getState().preferences.theme).toBe('system');

    const ok = await usePreferencesStore
      .getState()
      .updatePreferences({ theme: 'dark' });
    expect(ok).toBe(true);
    expect(usePreferencesStore.getState().preferences.theme).toBe('dark');

    usePreferencesStore.getState().resetInMemory();
    await usePreferencesStore.getState().hydrate();
    expect(usePreferencesStore.getState().preferences.theme).toBe('dark');
  });

  it('hydrates and toggles favorite technique IDs', async () => {
    await useFavoritesStore.getState().hydrate();
    expect(useFavoritesStore.getState().favoriteIds).toEqual([]);

    await useFavoritesStore
      .getState()
      .toggleFavorite('technique-gentle-paced-v1');
    expect(
      useFavoritesStore.getState().isFavorite('technique-gentle-paced-v1')
    ).toBe(true);

    useFavoritesStore.getState().resetInMemory();
    await useFavoritesStore.getState().hydrate();
    expect(useFavoritesStore.getState().favoriteIds).toEqual([
      'technique-gentle-paced-v1',
    ]);
  });

  it('hydrates onboarding state and persists completion with profile and mood', async () => {
    await useOnboardingStore.getState().hydrate();
    expect(useOnboardingStore.getState().onboarding.completed).toBe(false);

    const ok = await useOnboardingStore.getState().completeOnboarding({
      safetyNoticeVersion: '1.0.0',
      userName: 'Maya',
      userAge: 26,
      initialMood: 'Anxious',
    });
    expect(ok).toBe(true);
    expect(useOnboardingStore.getState().onboarding.completed).toBe(true);
    expect(useOnboardingStore.getState().onboarding.userName).toBe('Maya');
    expect(useOnboardingStore.getState().onboarding.userAge).toBe(26);
    expect(useOnboardingStore.getState().onboarding.initialMood).toBe('Anxious');

    useOnboardingStore.getState().resetInMemory();
    await useOnboardingStore.getState().hydrate();
    expect(useOnboardingStore.getState().onboarding.completed).toBe(true);
    expect(useOnboardingStore.getState().onboarding.userName).toBe('Maya');
    expect(useOnboardingStore.getState().onboarding.userAge).toBe(26);
    expect(useOnboardingStore.getState().onboarding.initialMood).toBe('Anxious');
  });
});
