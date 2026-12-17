# Architecture & Product Decisions

This document records key architectural and implementation decisions for the **Keep Breathing** local-only mobile application.

## 1. Local-Only, No-Backend Architecture (Phase 0)

- **Decision:** Build a 100% frontend/on-device application using React Native, Expo (SDK 58), and TypeScript.
- **No backend or auth:** No sign-up, sign-in, user accounts, Clerk, Supabase, Prisma, Express, Firebase, or remote APIs.
- **Offline-first:** All core breathing flows, catalogue browsing, session timing, history, streaks, and local reminders work offline after installation.
- **Bundled catalogue:** Breathing techniques are shipped in `src/data/breathing-techniques.json` and validated at runtime with Zod.

## 2. Technology Stack & Libraries (Phase 0)

| Area | Choice | Notes |
| --- | --- | --- |
| Framework | Expo `~58.1.3` + React Native `0.88.2` | Continuous Native Generation (`app.json` + plugins; no manual `ios/` or `android/` folders) |
| Language | TypeScript `~6.0.3` (`strict: true`) | Path alias `@/*` -> `./src/*` |
| Navigation | `expo-router` `~58.1.0` | Routes live in `src/app/` |
| Local persistence | `@react-native-async-storage/async-storage` `2.2.0` | Wrapped behind typed repositories with versioned keys & migrations |
| State management | `zustand` `^5.1.0` | Focused stores (`preferences`, `favorites`, `session`, `history`, `onboarding`) |
| Validation | `zod` `^4.6.7` | Validates bundled JSON catalogue and persisted AsyncStorage records |
| Animation | `react-native-reanimated` `4.7.1` | Driven by the local session engine snapshot, with reduced-motion fallback |
| Haptics & Reminders | `expo-haptics` `~58.0.8`, `expo-notifications` `~58.1.11` | Optional local-only cues and scheduled local reminders |
| Testing | `jest` `~30.5.2`, `jest-expo` `~58.0.16`, `@testing-library/react-native` `^14.1.1` | Deterministic clock injection for timer tests |

## 3. Web Output Mode (Phase 0)

- **Decision:** Changed `expo.web.output` in `app.json` from `"server"` to `"static"` because this application has no backend server or API routes.

## 4. Bundled Catalogue Validation Policy (Phase 1)

- **Decision:** Enforce strict Zod validation on `src/data/breathing-techniques.json` with `MAX_PHASE_DURATION_SECONDS = 60` and `MAX_ESTIMATED_MINUTES = 60`.
- **Policy:** Every `hold` phase in the MVP catalogue must set `isSkippable: true`, and `hasBreathHold` must match the presence of `hold` phases.
- **Error handling:** `createTechniqueCatalogService` throws in `__DEV__` when `throwOnErrorInDev: true` so authoring mistakes are caught immediately, while exposing `isLoaded()` / `getLoadError()` for recoverable production UI handling.

## 5. Local Storage & Repository Design (Phase 2)

- **Decision:** Abstract `AsyncStorage` behind a minimal `KeyValueStorage` interface in `src/storage/asyncStorageAdapter.ts`. This allows unit tests to run against `createInMemoryStorage` while production uses `AsyncStorage` without screens/components ever importing `AsyncStorage` directly.
- **Corrupt-data recovery:** If a stored JSON payload fails `JSON.parse` or Zod validation, the raw payload is backed up to `${key}:corrupt-backup` (best effort) and only that key is reset to a safe default, preserving all other app keys.
- **Clear-data scope:** `clearAllAppOwnedStorage` removes only `APP_OWNED_STORAGE_KEYS` via `multiRemove`, never calling a global `AsyncStorage.clear()`.

## 6. Navigation, Theme & Hydration Foundation (Phase 3)

- **Navigation:** Replaced the template's 2-tab `NativeTabs` layout with Expo Router `<Tabs>` in `src/app/(tabs)/_layout.tsx` (Home, Explore, Progress, Settings) using `expo-symbols`, nested inside a root `<Stack>` in `src/app/_layout.tsx` alongside `onboarding`, `techniques/[slug]`, and `session/[slug]`.
- **Theme:** Added a calm sage/slate light & dark palette in `src/theme/tokens.ts` and `useAppTheme()` respecting the user's persisted `system | light | dark` preference.
- **Bootstrap:** `useAppBootstrap` runs `runStorageMigrations()` and hydrates preferences, favourites, and onboarding before hiding the splash screen; session history is not awaited at startup so launch remains fast.

## 7. Breathing Session Engine & Lifecycle (Phase 5)

- **Decision:** `createSession` in `src/domain/breathing/sessionEngine.ts` uses an injected `SessionClock` and walks phase boundaries sequentially inside `advanceToNow(nowMs)` so delayed UI intervals never cause timer drift or miss cycle-boundary completions.
- **Skip policy:** `skipCurrentPhase()` only works on phases with `isSkippable: true` and records only time elapsed before the skip, never the skipped phase duration.
- **Background & crash policy:** `useSessionStore.handleAppStateChange` pauses running sessions when the app leaves `'active'`, and `reconcileInterruptedSessionCheckpoint` converts any stale checkpoint on next launch to `'interrupted'` (never `'completed'`).

## 8. Guided Session Visual & Accessibility Cues (Phase 6)

- **Single source of truth:** `BreathingGuideVisual` derives orb scale, phase label, countdown, and the 3-phase orbital dot directly from `SessionSnapshot`, refreshed every `100ms` by `refreshTick()` while `status === 'running'`.
- **Reduced motion:** When `AccessibilityInfo.isReduceMotionEnabled()` is true, the orb stays at a static scale (`0.86`) and hides the orbital dot while keeping phase text and countdown clear.
- **Screen reader & haptics:** `useSessionCues` announces phase changes via `AccessibilityInfo.announceForAccessibility` only on phase transitions (never on countdown ticks) and triggers light `expo-haptics` only when `preferences.hapticsEnabled` is true.

## 9. Progress, Streaks & History (Phase 7)

- **Streak & metric rules:** Only `status === 'completed'` sessions count toward completed session totals, streaks, and the weekly chart; `ended-early` and `interrupted` sessions remain visible in the recent history list with explicit status badges.
- **Calendar math:** `localDayKey` (`YYYY-MM-DD`) arithmetic uses `Date.UTC` in `src/domain/progress/streaks.ts` so DST transitions never shift calendar days.

## 10. Local Reminders, Export & Data Reset (Phase 8)

- **Notifications (`expo-notifications` SDK 58):** Scheduled using `SchedulableTriggerInputTypes.WEEKLY` with 1-based weekdays (`weekday + 1`, where `1` is Sunday). Permissions are only requested when the user enables reminders, and denial never blocks other features.
- **Export:** `exportLocalData` shares a formatted JSON payload (`EXPORT_SCHEMA_VERSION = 1`) via React Native's `Share.share`, excluding ephemeral platform `notificationId` values and the bundled technique catalogue.
- **Clear data:** `clearAllLocalData` cancels all scheduled reminders, removes only `APP_OWNED_STORAGE_KEYS`, resets in-memory Zustand stores, and routes back to onboarding.

## 11. Phase Audio Cues (Post-Phase 8 Enhancement)

- **Library:** Used `expo-audio` (`useAudioPlayer`) verified for Expo SDK 58.
- **Bundled assets:** Added three locally bundled, soft sine-chime WAV files in `assets/sounds/` (`inhale.wav`, `hold.wav`, `exhale.wav`) so audio cues work 100% offline.
- **Controls:** Exposed `Sound cues` toggle (`preferences.soundEnabled`) in Settings; `rest` phases reuse the gentle `hold.wav` chime.
