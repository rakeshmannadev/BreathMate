# Implementation Checklist

Source of truth: [BREATHING_APP_FRONTEND_AGENT_GUIDE.md](../doc/BREATHING_APP_FRONTEND_AGENT_GUIDE.md)

## Phases

- [x] **Phase 0** — Repository inspection and project foundation
  - [x] Inspect workspace and confirm new repository with no backend/auth code
  - [x] Scaffold Expo SDK 58 TypeScript + Expo Router app (`src/app/`)
  - [x] Install MVP dependencies (`@react-native-async-storage/async-storage`, `zustand`, `zod`, `expo-haptics`, `expo-notifications`, `jest`, `jest-expo`, `@testing-library/react-native`)
  - [x] Create `docs/DECISIONS.md`, `docs/IMPLEMENTATION_CHECKLIST.md`, and `README.md`
  - [x] Verify `lint`, `typecheck`, `test`, and `expo-doctor`
- [x] **Phase 1** — Domain types and bundled catalogue
  - [x] Create TypeScript catalogue types (`src/domain/breathing/types.ts`)
  - [x] Create Zod schema and validation rules (`src/domain/breathing/catalogSchema.ts`)
  - [x] Add initial `src/data/breathing-techniques.json` with 4 techniques
  - [x] Implement `src/services/techniqueCatalog.service.ts`
  - [x] Add unit tests for schema validation and catalogue service
- [x] **Phase 2** — Local storage foundation
  - [x] Verify `@react-native-async-storage/async-storage` (`2.2.0`)
  - [x] Create namespaced keys (`src/storage/storageKeys.ts`) and Zod models (`src/storage/models.ts`)
  - [x] Create storage adapter with corrupt-key backup & safe defaults (`src/storage/asyncStorageAdapter.ts`)
  - [x] Implement schema metadata and migration runner (`src/storage/storageVersion.ts`, `src/storage/migrations.ts`)
  - [x] Implement typed repositories for preferences, favorites, onboarding, sessions, and reminders
  - [x] Add unit tests for migrations and repositories
- [x] **Phase 3** — App shell, navigation, and design foundation
  - [x] Add Zustand hydration stores (`preferences`, `favorites`, `onboarding`) and `useAppBootstrap`
  - [x] Add design tokens (`src/theme/tokens.ts`), `useAppTheme`, and reusable UI/state components
  - [x] Implement Expo Router root stack, 4-tab navigation (`Home`, `Explore`, `Progress`, `Settings`), and `onboarding`
  - [x] Add placeholder stack routes `techniques/[slug]` and `session/[slug]`
  - [x] Add unit and component tests for stores and common UI components
- [x] **Phase 4** — Catalogue and technique details UI
  - [x] Build `TechniqueCard` with category badge, optional-hold indicator, and favourite toggle
  - [x] Build `ExploreCatalogView` with search, category/favourites filters, empty state, and error state
  - [x] Build `TechniqueDetailView` and `techniques/[slug]` with phase sequence, cycle summary, safety notes, and duration selector
  - [x] Update Home screen with duration selector and quick favourites shortcuts
  - [x] Add component tests for catalogue filtering, search, favourites, and technique details
- [x] **Phase 5** — Breathing session engine
  - [x] Implement pure session state machine and `SessionClock` abstraction (`src/domain/breathing/sessionEngine.ts`)
  - [x] Implement deterministic timestamp-based phase transitions, cycle-boundary completion, and skippable holds
  - [x] Implement `getLocalDayInfo` and `buildSessionRecord` (`src/domain/sessions/sessionRecord.ts`)
  - [x] Implement `useSessionStore` with `AppState` auto-pause, duplicate-write guard, and interrupted-checkpoint recovery
  - [x] Add unit tests for session engine, timezone day keys, and session store
- [x] **Phase 6** — Guided session UI and animation
  - [x] Build `BreathingGuideVisual` driven by `SessionSnapshot` with reduced-motion fallback and optional 3-phase dot motif
  - [x] Add optional haptic cues and phase-change screen reader announcements (`src/hooks/use-session-cues.ts`)
  - [x] Build `GuidedSessionView` (pre-start safety review, active controls, skip-hold, paused banner, completion summary)
  - [x] Wire `src/app/session/[slug].tsx` to `useSessionStore`, `AppState`, and 100ms display refresh
  - [x] Add component tests for guided session UI, skip-hold visibility, pause/resume, completion, and reduced motion
- [x] **Phase 7** — Session history and progress
  - [x] Implement pure streak & weekly summary logic (`src/domain/progress/streaks.ts`)
  - [x] Implement `useHistoryStore` and update on session completion/end (`src/stores/history.store.ts`)
  - [x] Build `WeeklyPracticeChart` and `ProgressView` (`src/app/(tabs)/progress.tsx`)
  - [x] Wire today's completed practice on Home and daily habit target / default duration / haptics controls in Settings
  - [x] Add unit and component tests for streaks, calendar boundaries, and `ProgressView`
- [x] **Phase 8** — Reminders, export, and privacy controls
  - [x] Implement `reminder.service.ts` using `expo-notifications` (`WEEKLY` triggers, permission handling, startup reconciliation)
  - [x] Implement `export.service.ts` (`buildLocalDataExportPayload`, `exportLocalData`, `clearAllLocalData`)
  - [x] Build `ReminderSettingsCard` and wire Reminders, Export, Clear Data (with confirmation), and App Version in `Settings`
  - [x] Wire `reconcileRemindersOnStartup()` in `useAppBootstrap`
  - [x] Add unit tests for reminder scheduling/reconciliation and export/clear-data flows
- [ ] **Phase 9** — QA and release readiness

## MVP Definition of Done

- [ ] App launches without account creation or authentication
- [ ] Core features work in airplane mode
- [ ] Breathing techniques are loaded from bundled JSON and validated with Zod
- [ ] Technique details and safety notes are displayed
- [ ] Session duration selection and local timestamp-based session engine work deterministically
- [ ] Breathing visualisation follows the engine state (with reduced-motion fallback)
- [ ] Pause, resume, optional hold skip, and end session controls work
- [ ] Backgrounding automatically pauses the active session
- [ ] Completed session history, progress, and streaks persist locally
- [ ] Preferences and favourites persist locally
- [ ] Local reminders work when permission is granted and degrade gracefully when denied
- [ ] Local JSON export and clear-all-data controls work
- [ ] Automated tests pass and device testing is documented
