# Breathing & Relaxation App — Frontend-Only Development Brief

> **Purpose:** This document is the source of truth for an agentic IDE (Antigravity, Cursor, Windsurf, Claude Code, or another coding agent) building the mobile application.
>
> **Scope:** Build the complete mobile app frontend and its local data layer. There is **no backend**, **no user authentication**, **no remote database**, and **no runtime API dependency** in this version.
>
> **Product concept:** A calm, guided breathing companion inspired by a visual 4-7-8 breathing demonstration. The app uses an animated breathing guide, locally bundled breathing-technique JSON, on-device session history, preferences, progress summaries, and optional local reminders.

---

## 0. Instructions to the coding agent

You are the senior React Native engineer responsible for implementing this application. Work in small, reviewable phases. Do not generate the entire application in one pass.

### 0.1 Inspect before editing

1. Inspect the repository, package manager, Node version, Expo SDK, installed dependencies, project structure, app configuration, and Git status.
2. Determine whether this is an existing Expo application or a new repository. Preserve working functionality and conventions where possible.
3. Inspect existing navigation, design tokens, state management, linting, formatting, and test setup before introducing replacements.
4. Do not overwrite files blindly. Summarise the existing structure and propose the smallest safe changes before implementation.
5. Check the current official documentation for the installed Expo SDK and any libraries you plan to add. Do not assume that a package API from an older Expo SDK is still current.
6. If the repository already contains Clerk, Supabase, Prisma, Express, or backend code, do not extend it. The product decision for this version is to remove those dependencies from the app runtime. Before deleting existing configuration or packages, identify the references and explain the proposed cleanup. Do not remove unrelated code.
7. Create or update `README.md`, `.env.example` only if environment variables are genuinely needed, and the implementation checklist. This application should not need secrets or environment variables for its core functionality.

### 0.2 Non-negotiable product and architecture rules

- Build a **React Native application with Expo and TypeScript**.
- There is **no sign-up, sign-in, account, profile identity, or authentication flow**.
- Do not integrate Clerk.
- Do not integrate Supabase.
- Do not use Prisma, Express, Node API routes, Firebase, or another backend for this version.
- Do not create API clients, remote repositories, or network synchronisation features.
- Store user-generated application data locally on the device.
- Keep the breathing-technique catalogue in version-controlled JSON files bundled with the application.
- Core functionality must work in airplane mode after installation.
- The breathing timer and phase transitions must run locally on the device. Never use a network request or a remote timer to drive the exercise.
- Keep UI components separate from business logic, timer logic, catalogue parsing, and persistence.
- Use stable IDs for techniques and sessions. Never use an array index as a persistent identifier.
- Add tests with each feature. Do not postpone all tests until the end.
- Do not invent health claims. This is a wellness and guided-practice app, not a medical device or treatment.
- Do not add analytics, advertising SDKs, crash-reporting SDKs, or third-party tracking without explicit product approval.
- Never place secrets, access tokens, or credentials in the app. None should be necessary for this architecture.

### 0.3 Required agent behaviour

At the end of every implementation phase, report:

1. Files created or modified.
2. Features implemented.
3. Architecture and library decisions made.
4. Commands executed (lint, typecheck, tests, Expo checks) and their results.
5. Tests added and test results.
6. Any manual device testing still required.
7. Any blockers or assumptions that need product-owner approval.

Do not silently expand scope. Record meaningful decisions in `docs/DECISIONS.md` and update `docs/IMPLEMENTATION_CHECKLIST.md`.

---

## 1. Product vision and MVP scope

### 1.1 Product goal

Build a mobile-first breathing companion that helps people practise comfortable, guided breathing through clear visual and optional audio cues.

Users should be able to:

- Open the app and begin a guided breathing session without creating an account.
- Browse a catalogue of breathing techniques bundled with the application.
- Read the purpose, instructions, duration, and safety notes for each technique.
- Choose a practice duration and start a session.
- Follow an animated visual guide, phase label, countdown, and optional sound or haptic cues.
- Pause, resume, skip an optional hold, or end a session at any time.
- Complete a session without an internet connection.
- Review locally stored session history, total practice time, daily activity, and streaks.
- Save favourite techniques and personal preferences.
- Configure optional reminders using local device notifications.
- Export or delete locally stored app data.

### 1.2 Out of scope

Do not implement these features in the MVP:

- User authentication or accounts.
- Cloud database or cross-device synchronisation.
- Backend, REST API, GraphQL, WebSockets, or server-side jobs.
- Remote content management or remote technique catalogue updates.
- Social profiles, friends, shared sessions, or leaderboards.
- AI-generated breathing recommendations.
- Wearable, heart-rate, HRV, or blood-oxygen integrations.
- Medical assessment, diagnosis, or treatment recommendations.
- Subscription, payment, or advertising flows.
- Admin dashboard or CMS.

### 1.3 Reference experience

The supplied reference video demonstrates a 4-7-8 breathing cycle and uses:

| Element | Reference behaviour |
|---|---|
| Technique | 4-7-8 breathing |
| Inhale | 4 seconds, gently through the nose |
| Hold | 7 seconds, gently |
| Exhale | 8 seconds, gently through the mouth |
| Visual path | A dot moves around a triangular path |
| Breathing illustration | Lung illustration expands and contracts |
| Phase guidance | Current instruction is displayed clearly |
| Countdown | Remaining time in the current phase |
| Visual mood | Calm, uncluttered, soft gradients, minimal distractions |

Use this as inspiration for the guided-session experience. Do not assume that all app screens need a triangle, lung illustration, or gradient. The active session screen should be the most immersive and visually focused screen.

### 1.4 Product assumptions for the MVP

Unless explicitly changed by the product owner:

- Design the initial content for adults. Do not collect date of birth or attempt to verify a user's age in this local-only MVP.
- Make a comfortable, gentle, no-hold technique the default recommendation.
- Include 4-7-8 as an optional technique because it is the reference technique, not as a mandatory or universally suitable routine.
- Breath holds are optional. The user must be able to skip them or stop the exercise.
- Support a small set of practice durations, such as 1, 3, 5, and 10 minutes. Keep these as configuration, not hardcoded UI assumptions.
- Use on-device local notifications for reminders.
- Persist only the information needed for preferences, favourites, session history, and progress.
- Store data only on the device. Make the loss-of-data implications visible in Settings or the privacy notice.

---

## 2. Technology stack and recommended libraries

### 2.1 Required stack

| Area | Technology | Responsibility |
|---|---|---|
| Mobile framework | React Native + Expo | iOS and Android application |
| Language | TypeScript | Type safety |
| Navigation | Expo Router, if not already using another working navigation setup | File-based app navigation |
| Local persistence | `@react-native-async-storage/async-storage` | Preferences, favourites, onboarding state, and session records |
| State management | Zustand (recommended) or the project's existing state solution | Shared app/session state |
| Runtime validation | Zod | Validate bundled JSON and persisted local data |
| Animation | React Native Reanimated (recommended) | Smooth breathing visualisation |
| Haptics | `expo-haptics` (optional) | Optional tactile phase cues |
| Notifications | `expo-notifications` | Local practice reminders |
| Testing | Jest or Vitest with the repository's compatible React Native setup; React Native Testing Library | Unit and component tests |

Use compatible stable versions for the project's installed Expo SDK. The coding agent must check the current Expo installation guidance before adding or upgrading packages. Avoid upgrading the Expo SDK as an incidental part of feature work.

### 2.2 Local storage decision

Use **AsyncStorage as the MVP's primary persistent storage**, behind a small storage/repository abstraction.

Why this is appropriate for the first release:

- The data volume is small: preferences, favourites, onboarding flags, and lightweight session summaries.
- No server or account is required.
- It is supported by Expo / React Native workflows.
- It allows the app to run offline.

Important constraints:

- AsyncStorage is persistent key-value storage, not an encrypted vault or relational database.
- Do not store passwords, authentication tokens, payment data, medical records, or highly sensitive information.
- Do not persist a UI animation frame or a timer tick every second.
- Keep session records compact and bounded. Add pagination or retention controls if the app later stores a large history.
- If the product later requires a large queryable history, complex filtering, or transactional writes, evaluate Expo SQLite as a local database. Do not add SQLite in the MVP unless the existing app already uses it or the product owner approves the change.

### 2.3 Architecture overview

```text
React Native + Expo
│
├── App presentation
│   ├── Home / Today
│   ├── Technique catalogue
│   ├── Technique details
│   ├── Guided session
│   ├── Progress / History
│   └── Settings
│
├── Feature and domain logic
│   ├── Technique catalogue service (bundled JSON)
│   ├── Breathing session engine (pure TypeScript)
│   ├── Session history service
│   ├── Progress / streak calculator
│   ├── Preferences service
│   └── Reminder service (Expo local notifications)
│
├── State management
│   ├── App preferences store
│   ├── Session runtime store
│   └── Session history store
│
└── Local persistence
    └── AsyncStorage
        ├── storage metadata / schema version
        ├── preferences
        ├── favourites
        ├── onboarding state
        ├── session history
        └── reminder preferences

Bundled application assets
└── src/data/breathing-techniques.json
```

### 2.4 Separation of responsibilities

- **Screens:** Compose feature components and navigate. Avoid embedding persistence or timer algorithms in screens.
- **Components:** Presentational UI such as phase labels, countdowns, progress rings, cards, and breathing illustrations.
- **Hooks:** Connect UI to stores and application services.
- **Services:** Implement use cases such as loading techniques, completing a session, exporting data, and scheduling reminders.
- **Domain:** Pure TypeScript models and algorithms. Keep this independent of React Native wherever possible.
- **Repositories:** Provide typed methods for reading and writing local data. Screens and components must not call AsyncStorage directly.
- **Data:** Bundled JSON catalogue and its TypeScript/Zod schema.

---

## 3. Application navigation and screen scope

Use the repository's existing navigation if it is already stable. For a new app, use Expo Router and a simple navigation structure. Avoid unnecessary nested navigators.

### 3.1 Recommended navigation

A simple bottom-tab structure is sufficient:

1. **Home** — welcome message, suggested practice, quick start, today's progress.
2. **Explore** — breathing technique catalogue and categories.
3. **Progress** — practice totals, calendar/activity, streak, and history.
4. **Settings** — sound, haptics, reminders, theme, privacy, export, and reset data.

Technique details and the guided session should be stack screens opened from Home or Explore. The guided session should hide distracting navigation controls.

Example Expo Router structure:

```text
app/
├── _layout.tsx
├── (tabs)/
│   ├── _layout.tsx
│   ├── index.tsx                 # Home
│   ├── explore.tsx               # Catalogue
│   ├── progress.tsx              # Statistics and history
│   └── settings.tsx              # Preferences and privacy
├── techniques/
│   └── [slug].tsx                # Technique details
└── session/
    └── [slug].tsx                # Guided breathing session

src/
├── components/
├── features/
├── data/
├── domain/
├── hooks/
├── services/
├── stores/
├── storage/
├── theme/
├── types/
└── utils/
```

The agent may adjust route naming to the existing app, but keep the feature boundaries.

### 3.2 Home screen requirements

The Home screen should make starting a session obvious.

Include:

- A calm welcome/header area.
- A prominent primary action such as **Start breathing**.
- A recommended or recently used technique.
- A short duration selector (for example 1, 3, 5, or 10 minutes).
- Today's completed practice time or a simple daily goal indicator.
- A small entry point to explore all techniques.
- Optional favourite/recent technique shortcuts.

Do not show fabricated live health measurements, heart rate, stress scores, oxygen saturation, or nervous-system status.

### 3.3 Explore catalogue screen requirements

Include:

- Technique cards with name, short description, approximate session duration, and category.
- Optional category chips such as Relaxation, Focus, Wind Down, and Beginner.
- A favourite toggle.
- A details view with phases, instructions, suitable-use description, and safety notes.
- Clear labels for techniques that include a hold phase.

The catalogue must be read from the bundled JSON file, not copied into multiple UI components.

### 3.4 Technique details screen requirements

Show:

- Technique name and description.
- Goal/category, difficulty label if used, and recommended duration range.
- A simple phase sequence, such as Inhale → Exhale.
- A cycle duration summary.
- Instructions for each phase.
- Technique-specific safety notes.
- A prominent Start session action.

Do not phrase technique descriptions as medical advice or promise a clinical outcome.

### 3.5 Guided session screen requirements

This is the signature screen and should take the most design attention.

Display:

- A central animated breathing visual (circle, lungs, or another accessible visual).
- Optional triangular path indicator inspired by the reference video.
- Current phase label: Inhale, Hold, Exhale, or Rest.
- Current instruction, e.g. “Breathe in gently”.
- A clear countdown for the current phase.
- Overall session progress or elapsed/remaining time.
- Pause/resume control.
- End session control.
- Skip-hold action only when the current technique has an optional hold phase.
- Optional sound and haptic status controls, subject to user preferences.

The animation must be driven by the local session engine. Avoid excessive effects, flashing, rapid scaling, or mandatory sound. Respect reduced-motion settings where feasible.

### 3.6 Progress screen requirements

Show only metrics derived from actual local session records:

- Total completed sessions.
- Total practice duration.
- Current streak and longest streak.
- Weekly practice chart.
- Calendar/activity view or a lightweight daily history list.
- Recent sessions with technique, date, and duration.

Explain the streak definition in the UI or help text. Do not label practice totals as medical progress or proof that a condition has improved.

### 3.7 Settings screen requirements

Include:

- Sound cues on/off.
- Voice guidance on/off, if voice assets are implemented.
- Haptics on/off.
- Default session duration.
- Daily practice goal (a habit target, not a health prescription).
- Reminder enabled/disabled, time, and weekdays.
- Theme preference (system/light/dark) if themes are supported.
- Privacy/data information explaining that data is stored locally.
- Export local data.
- Clear all app data with confirmation.
- App version/build information where available.

---

## 4. Bundled breathing catalogue JSON

### 4.1 Source of truth

Create a single bundled catalogue file:

```text
src/data/breathing-techniques.json
```

All technique discovery, detail pages, and session setup must use this file through a catalogue service. Never hardcode technique phase values inside a screen.

The catalogue is shipped with the app. It does not require an API call and is available offline.

### 4.2 TypeScript domain types

Create typed domain types similar to:

```ts
export type BreathingPhaseType = 'inhale' | 'hold' | 'exhale' | 'rest';
export type BreathingChannel = 'nose' | 'mouth' | 'comfortable' | 'none';
export type VisualState = 'expand' | 'hold' | 'contract' | 'rest';
export type TechniqueCategory =
  | 'relaxation'
  | 'focus'
  | 'wind-down'
  | 'beginner';

export interface BreathingPhase {
  id: string;
  type: BreathingPhaseType;
  durationSeconds: number;
  instruction: string;
  shortInstruction?: string;
  channel: BreathingChannel;
  visualState: VisualState;
  isSkippable?: boolean;
}

export interface BreathingTechnique {
  id: string;
  slug: string;
  version: number;
  name: string;
  shortDescription: string;
  description: string;
  category: TechniqueCategory;
  tags: string[];
  difficulty: 'beginner' | 'intermediate';
  estimatedMinutes: number[];
  cycle: {
    phases: BreathingPhase[];
    repeatUntilSessionEnds: true;
  };
  safetyNotes: string[];
  hasBreathHold: boolean;
  isFeatured?: boolean;
  sortOrder: number;
}
```

Adjust the types only when needed. Keep the catalogue format consistent and documented.

### 4.3 Example catalogue JSON

The initial catalogue should contain at least these four techniques. Copywriting and exact phase values should be reviewed before release; they are examples of app content, not clinical prescriptions.

```json
[
  {
    "id": "technique-gentle-paced-v1",
    "slug": "gentle-paced-breathing",
    "version": 1,
    "name": "Gentle Paced Breathing",
    "shortDescription": "A comfortable, even breathing rhythm.",
    "description": "Follow a gentle rhythm without holding your breath. Keep each breath comfortable and natural; do not force a deep inhale.",
    "category": "beginner",
    "tags": ["gentle", "beginner", "no-hold"],
    "difficulty": "beginner",
    "estimatedMinutes": [1, 3, 5, 10],
    "cycle": {
      "repeatUntilSessionEnds": true,
      "phases": [
        {
          "id": "inhale",
          "type": "inhale",
          "durationSeconds": 4,
          "instruction": "Breathe in gently",
          "shortInstruction": "Breathe in",
          "channel": "comfortable",
          "visualState": "expand"
        },
        {
          "id": "exhale",
          "type": "exhale",
          "durationSeconds": 4,
          "instruction": "Breathe out gently",
          "shortInstruction": "Breathe out",
          "channel": "comfortable",
          "visualState": "contract"
        }
      ]
    },
    "safetyNotes": [
      "Keep the breath soft and comfortable; do not force a deep breath.",
      "Return to your normal breathing or stop if you feel uncomfortable."
    ],
    "hasBreathHold": false,
    "isFeatured": true,
    "sortOrder": 1
  },
  {
    "id": "technique-extended-exhale-v1",
    "slug": "extended-exhale",
    "version": 1,
    "name": "Extended Exhale",
    "shortDescription": "A gentle rhythm with a slightly longer exhale.",
    "description": "Use a comfortable inhale followed by a slightly longer, unforced exhale. Shorten the timing whenever needed.",
    "category": "relaxation",
    "tags": ["relaxation", "no-hold", "gentle"],
    "difficulty": "beginner",
    "estimatedMinutes": [1, 3, 5],
    "cycle": {
      "repeatUntilSessionEnds": true,
      "phases": [
        {
          "id": "inhale",
          "type": "inhale",
          "durationSeconds": 4,
          "instruction": "Breathe in comfortably",
          "shortInstruction": "Breathe in",
          "channel": "comfortable",
          "visualState": "expand"
        },
        {
          "id": "exhale",
          "type": "exhale",
          "durationSeconds": 6,
          "instruction": "Let the breath out gently",
          "shortInstruction": "Breathe out",
          "channel": "comfortable",
          "visualState": "contract"
        }
      ]
    },
    "safetyNotes": [
      "Do not force the exhale or empty your lungs completely.",
      "Return to normal breathing if the timing feels uncomfortable."
    ],
    "hasBreathHold": false,
    "isFeatured": true,
    "sortOrder": 2
  },
  {
    "id": "technique-four-seven-eight-v1",
    "slug": "four-seven-eight",
    "version": 1,
    "name": "4-7-8 Breathing",
    "shortDescription": "A structured inhale, optional hold, and extended exhale.",
    "description": "Follow the phases at a comfortable pace. The hold is optional: skip it if it feels uncomfortable, and never strain to match the countdown.",
    "category": "wind-down",
    "tags": ["structured", "breath-hold", "reference"],
    "difficulty": "intermediate",
    "estimatedMinutes": [1, 3, 5],
    "cycle": {
      "repeatUntilSessionEnds": true,
      "phases": [
        {
          "id": "inhale",
          "type": "inhale",
          "durationSeconds": 4,
          "instruction": "Breathe in gently through your nose",
          "shortInstruction": "Inhale",
          "channel": "nose",
          "visualState": "expand"
        },
        {
          "id": "hold",
          "type": "hold",
          "durationSeconds": 7,
          "instruction": "Pause gently; never strain",
          "shortInstruction": "Optional hold",
          "channel": "none",
          "visualState": "hold",
          "isSkippable": true
        },
        {
          "id": "exhale",
          "type": "exhale",
          "durationSeconds": 8,
          "instruction": "Breathe out gently through your mouth",
          "shortInstruction": "Exhale",
          "channel": "mouth",
          "visualState": "contract"
        }
      ]
    },
    "safetyNotes": [
      "This technique includes a breath-hold phase. The hold is optional.",
      "Do not force or strain to complete a phase.",
      "Skip the hold or stop and breathe normally if you feel uncomfortable, dizzy, or short of breath."
    ],
    "hasBreathHold": true,
    "isFeatured": true,
    "sortOrder": 3
  },
  {
    "id": "technique-box-breathing-v1",
    "slug": "box-breathing",
    "version": 1,
    "name": "Box Breathing",
    "shortDescription": "A four-part breathing pattern with optional pauses.",
    "description": "A structured four-part pattern. Both pause phases must be optional and skippable. Do not force a breath hold.",
    "category": "focus",
    "tags": ["structured", "breath-hold", "focus"],
    "difficulty": "intermediate",
    "estimatedMinutes": [1, 3, 5],
    "cycle": {
      "repeatUntilSessionEnds": true,
      "phases": [
        {
          "id": "inhale",
          "type": "inhale",
          "durationSeconds": 4,
          "instruction": "Breathe in gently",
          "shortInstruction": "Inhale",
          "channel": "comfortable",
          "visualState": "expand"
        },
        {
          "id": "hold-after-inhale",
          "type": "hold",
          "durationSeconds": 4,
          "instruction": "Pause gently or skip this phase",
          "shortInstruction": "Optional pause",
          "channel": "none",
          "visualState": "hold",
          "isSkippable": true
        },
        {
          "id": "exhale",
          "type": "exhale",
          "durationSeconds": 4,
          "instruction": "Breathe out gently",
          "shortInstruction": "Exhale",
          "channel": "comfortable",
          "visualState": "contract"
        },
        {
          "id": "hold-after-exhale",
          "type": "hold",
          "durationSeconds": 4,
          "instruction": "Pause gently or skip this phase",
          "shortInstruction": "Optional pause",
          "channel": "none",
          "visualState": "rest",
          "isSkippable": true
        }
      ]
    },
    "safetyNotes": [
      "Both pause phases are optional and can be skipped.",
      "Do not strain, compete with the timer, or continue if uncomfortable."
    ],
    "hasBreathHold": true,
    "isFeatured": false,
    "sortOrder": 4
  }
]
```

### 4.4 Catalogue validation

At application startup or catalogue-service initialisation:

- Parse the JSON using a Zod schema.
- Fail clearly in development if the bundled catalogue is invalid.
- In production, show a recoverable error state if catalogue loading/validation fails. Do not crash with an unhandled exception.
- Validate unique `id` and `slug` values.
- Require at least two phases per cycle.
- Require positive, finite phase durations within a sensible content limit.
- Ensure every `hold` phase is marked skippable for the initial product policy.
- Ensure `hasBreathHold` matches the actual phases.
- Ensure `estimatedMinutes` contains supported, positive durations.
- Reject unknown phase types, categories, channels, and visual states.
- Keep `version` as a positive integer.

Create a `techniqueCatalogService` with methods such as:

```ts
getAllTechniques(): BreathingTechnique[]
getTechniqueBySlug(slug: string): BreathingTechnique | undefined
getFeaturedTechniques(): BreathingTechnique[]
getTechniquesByCategory(category: TechniqueCategory): BreathingTechnique[]
searchTechniques(query: string): BreathingTechnique[]
```

The service should return typed data and should not depend on React components.

---

## 5. Local data model and persistence

### 5.1 Data that is stored locally

| Data | Stored? | Reason |
|---|---:|---|
| Bundled breathing catalogue | No user-specific copy required | Shipped with the application as JSON |
| User preferences | Yes | Restore settings between launches |
| Favourite technique IDs | Yes | Restore favourites |
| Onboarding completion | Yes | Avoid repeating onboarding |
| Completed sessions | Yes | Practice history and progress |
| Incomplete/aborted session | Optional, minimal | Restore a safe interrupted-session state if needed |
| Reminder configuration | Yes | Rebuild local notification schedule |
| Raw animation progress / every timer tick | No | Temporary runtime state only |
| Credentials or account tokens | No | No authentication exists |
| Medical measurements/history | No | Not required for the product |

### 5.2 TypeScript persistence models

Use explicit versioned types. Suggested shapes:

```ts
export interface AppPreferences {
  soundEnabled: boolean;
  voiceGuidanceEnabled: boolean;
  hapticsEnabled: boolean;
  defaultDurationMinutes: number;
  dailyGoalMinutes: number;
  theme: 'system' | 'light' | 'dark';
  updatedAt: string;
}

export interface ReminderSettings {
  enabled: boolean;
  localTime: string; // HH:mm, local device time
  weekdays: number[]; // 0 = Sunday ... 6 = Saturday
  notificationId?: string;
  updatedAt: string;
}

export type SessionStatus = 'completed' | 'ended-early' | 'interrupted';

export interface BreathingSessionRecord {
  id: string;
  techniqueId: string;
  techniqueSlug: string;
  techniqueVersion: number;
  techniqueNameSnapshot: string;
  status: SessionStatus;
  plannedDurationSeconds: number;
  actualDurationSeconds: number;
  completedCycles: number;
  startedAt: string; // ISO timestamp
  endedAt: string; // ISO timestamp
  timezoneAtStart: string; // IANA timezone when available
  localDayKey: string; // YYYY-MM-DD in timezoneAtStart
}

export interface OnboardingState {
  completed: boolean;
  completedAt?: string;
  safetyNoticeVersion?: string;
}
```

Keep a snapshot of technique name and version on the session record so history can still display correctly if catalogue copy changes in a later app release.

### 5.3 AsyncStorage key strategy

Use namespaced, versioned keys. Do not scatter string literals across the app.

```text
@breathing-app/storage-meta
@breathing-app/preferences:v1
@breathing-app/favorites:v1
@breathing-app/onboarding:v1
@breathing-app/sessions:v1
@breathing-app/reminder-settings:v1
@breathing-app/active-session:v1
```

Create a central `storageKeys.ts` file and a single typed storage layer.

### 5.4 Repository abstraction

Suggested structure:

```text
src/storage/
├── storageKeys.ts
├── asyncStorageAdapter.ts
├── storageVersion.ts
├── migrations.ts
├── repositories/
│   ├── preferences.repository.ts
│   ├── favorites.repository.ts
│   ├── sessions.repository.ts
│   ├── onboarding.repository.ts
│   └── reminders.repository.ts
└── index.ts
```

Requirements:

- Screens and components must not import AsyncStorage directly.
- Each repository must expose typed methods such as `get`, `set`, `update`, and `clear` as appropriate.
- Catch and handle storage read/write failures. A storage failure must not leave the UI permanently loading.
- Validate parsed persisted JSON with Zod before using it.
- Provide safe defaults when a key is absent.
- If persisted data is invalid, preserve a recoverable backup where practical, reset only the invalid key to a safe default, and log a development diagnostic without exposing user content.
- Do not silently wipe all app data because one key is malformed.
- Avoid writing on every render or timer tick.
- Use a single source of truth per persisted entity to avoid multiple stores racing to write the same key.

### 5.5 Storage schema version and migrations

Create a storage metadata object such as:

```json
{
  "schemaVersion": 1,
  "lastMigrationAt": "2026-12-14T00:00:00.000Z"
}
```

On app startup:

1. Read the current local storage schema version.
2. If no version exists, initialise the current version with defaults without overwriting existing keys unnecessarily.
3. If the installed version is older, run ordered, deterministic migrations.
4. Validate migrated data.
5. Persist the new schema version only after successful migration.
6. If migration fails, show a recoverable error and preserve the prior data for diagnosis; do not silently delete everything.

Keep migrations pure where possible and add tests for each migration.

### 5.6 Session history storage strategy

For the MVP, storing a compact array of session records in AsyncStorage is acceptable.

Implement:

- `addSession(record)`
- `getSessions({ limit, before })`
- `getSessionById(id)`
- `getCompletedSessions()`
- `deleteSession(id)`
- `clearSessionHistory()`

Use immutable updates and avoid loading the entire history into multiple independent stores. Add a reasonable maximum retention threshold only after product approval; do not silently delete old records. If history grows to thousands of records or query requirements become complex, propose migration to Expo SQLite.

---

## 6. App state management

### 6.1 Recommended stores

Use Zustand if the repository does not already have a suitable state manager. Keep stores focused:

- `usePreferencesStore`: hydrated user preferences.
- `useFavoritesStore`: favourite technique IDs.
- `useSessionStore`: ephemeral active session state and controls.
- `useHistoryStore`: session history and refresh state.
- `useOnboardingStore`: onboarding completion.

Do not create one giant store containing all UI state, data access, timers, and notification logic.

### 6.2 Hydration behaviour

- Show a lightweight splash/loading state until critical local preferences and storage version checks complete.
- Do not block the whole app on nonessential data such as a large history list.
- Provide defaults when no stored data exists.
- Expose a clear hydration status to screens.
- Avoid rendering a flash of incorrect theme or default settings before hydration completes.

### 6.3 Runtime state versus persisted state

Persist:

- Completed session summaries.
- Preferences.
- Favourites.
- Onboarding state.
- Reminder settings.

Keep in memory:

- Current animation progress.
- Current phase countdown display.
- Transient button/loading states.
- Temporary session engine timestamps, except for a minimal checkpoint when needed for interruption handling.

Do not persist animation progress every second.

---

## 7. Breathing session engine

### 7.1 Core architectural rule

The timer must be **local, deterministic, and independent of the network**.

The breathing engine should be implemented as pure TypeScript logic where possible. UI components subscribe to state and render the current phase; they should not calculate phase transitions independently.

### 7.2 Session setup

Before starting a session:

1. Resolve the technique by slug from the bundled catalogue.
2. Validate the selected duration against the technique's allowed durations.
3. Show technique-specific safety notes, especially if the technique contains breath holds.
4. Create a runtime session ID.
5. Initialise the engine with the technique phases and selected duration.
6. Start the local session clock only after the user taps Start.

### 7.3 Runtime states

Use an explicit state machine:

```text
idle
  └── start → running
running
  ├── pause → paused
  ├── end → ended-early
  ├── target duration reached at cycle boundary → completed
  └── app process lost / unrecoverable interruption → interrupted
paused
  ├── resume → running
  └── end → ended-early
completed / ended-early / interrupted
  └── close → idle
```

Do not represent the session state with unrelated booleans such as `isRunning`, `isPaused`, and `isCompleted` that can become contradictory.

### 7.4 Timer accuracy

Do not decrement a JavaScript counter once per second and assume it remains accurate. Timers can drift or pause when the app is backgrounded.

Use timestamp-based calculations:

- Store the current phase start timestamp.
- Calculate elapsed phase time from the current clock.
- Calculate remaining phase time as `phaseDuration - elapsedPhaseTime`.
- Use a short interval only to refresh the UI display; the interval itself is not the source of truth.
- Inject a clock abstraction into the pure engine so tests can control time.
- On pause, record the paused timestamp and freeze the elapsed calculation.
- On resume, shift the relevant start timestamp by the paused duration.

The engine should expose a snapshot similar to:

```ts
export interface SessionSnapshot {
  status: 'idle' | 'running' | 'paused' | 'completed' | 'ended-early' | 'interrupted';
  techniqueId: string;
  phaseIndex: number;
  phaseType: BreathingPhaseType;
  phaseRemainingSeconds: number;
  elapsedSeconds: number;
  targetDurationSeconds: number;
  completedCycles: number;
  cycleProgress: number; // 0..1
}
```

The actual interface may differ, but UI must receive one coherent snapshot from the engine.

### 7.5 Session duration and cycle boundary

For a duration-based session:

- The selected duration is the target, not a hard real-time cutoff inside a breath phase.
- Once elapsed time reaches the target, finish the current full cycle and then complete the session.
- This avoids abruptly cutting off the user's current phase.
- The session may exceed its target by up to one cycle duration. Display the target duration as approximate where useful.
- Handle optional skipped phases consistently: a skipped phase counts as skipped, not as time spent holding.
- A session should not report a completed cycle until all non-skipped phases in that cycle have ended.

If the product later prefers an exact cutoff, change this policy deliberately and test the effect on phase transitions.

### 7.6 Background and interruption behaviour

For the MVP, use a conservative foreground-first policy:

- When the app becomes inactive/backgrounded during a running session, pause the session automatically.
- Show a clear paused/resume state when the user returns.
- Do not allow a hidden session to continue issuing breath cues while the user is away.
- If the process is killed, do not assume the session completed.
- On the next launch, detect a stale active-session checkpoint and mark it interrupted or offer to discard it. Do not count it as a completed session.
- Never attempt to infer the user's breathing from the timer.

Use React Native `AppState` and test background/foreground transitions on physical devices.

### 7.7 Optional hold skipping

- Only show the skip control when the current phase has `isSkippable: true`.
- Skipping a hold should advance to the next phase immediately.
- Do not record the skipped phase duration as actual breathing time.
- The UI must not shame or penalise a user for skipping.
- Every hold phase in the initial catalogue must be skippable.

### 7.8 Session completion and saving

When a session ends:

- Calculate actual duration from timestamps.
- Save a compact session record to local history.
- Save `techniqueId`, `techniqueSlug`, technique name snapshot, technique version, target duration, actual duration, completed cycles, status, start/end timestamps, timezone, and local day key.
- Prevent duplicate writes if completion logic fires more than once.
- Show a calm completion screen with actual practice duration and a simple acknowledgement.
- Do not make medical claims such as “your nervous system is reset”.

For a user-initiated early end, optionally save an `ended-early` record for transparency. Do not count interrupted sessions as completed practice by default.

### 7.9 Pure engine API proposal

Create a module such as `src/domain/breathing/sessionEngine.ts`. Keep the API small and testable:

```ts
createSession(config, clock): SessionEngine
engine.start()
engine.pause()
engine.resume()
engine.skipCurrentPhase()
engine.end()
engine.getSnapshot()
engine.subscribe(listener)
engine.dispose()
```

This is a conceptual interface, not a requirement to use a class. A reducer plus clock service is also acceptable. Do not put React hooks inside the domain engine.

---

## 8. Breathing visualisation, animation, and cues

### 8.1 Visual behaviour

The main visual can combine:

- Expanding and contracting circle/lung illustration.
- Smooth scale or opacity transition tied to phase progress.
- Phase-specific state: expand, hold, contract, rest.
- Optional triangular path indicator with a moving dot.
- Countdown and clear phase instruction.

The visualisation must derive from the engine snapshot. Avoid two independent timers—one for animation and another for labels.

### 8.2 Animation requirements

- Use Reanimated if already installed or compatible with the Expo SDK.
- Keep animations smooth and restrained.
- Do not use sharp flashes, strobe effects, or rapid pulsing.
- When reduced motion is enabled or animations are unavailable, provide a static visual plus text and countdown.
- Ensure the countdown remains readable and is not the only way to understand the phase.
- Handle layout changes and device orientation without restarting the session.

### 8.3 Audio and haptic cues

- Sound, voice, and haptics must be optional and off/on according to user preferences.
- Never make audio essential to following the practice.
- Avoid startling tones or loud default volume.
- Haptics are supplementary; do not use them as the only phase indication.
- Avoid unnecessary background audio permissions. Confirm the current Expo audio API before implementing audio.
- Provide a silent mode and handle audio interruptions gracefully.

---

## 9. Local progress, statistics, and streaks

### 9.1 Metrics for the MVP

Calculate metrics from locally stored session records:

- Total completed sessions.
- Total completed practice minutes/seconds.
- Current streak.
- Longest streak.
- Practice duration by day for the current week.
- Recent session history.
- Most-used technique (optional).

Count only `completed` sessions in the primary completed-session statistics. Decide explicitly whether `ended-early` sessions appear in total practice time; recommended behaviour is to show them in history but keep completed-session totals separate.

### 9.2 Local calendar day and timezone

- Store absolute timestamps as ISO UTC timestamps.
- Capture the device's IANA timezone at session start when available.
- Generate a `localDayKey` (`YYYY-MM-DD`) using that timezone at the time of the session.
- Use `localDayKey` for day grouping and streaks so travelling later does not silently reassign old sessions.
- Handle unavailable timezone APIs with a documented local fallback.
- Do not derive a day key by slicing the UTC ISO string.

### 9.3 Streak definition

Use a transparent definition:

- A practice day is a local day with at least one completed session.
- Current streak is the consecutive run of practice days ending today, or yesterday if today has not yet had a session.
- Longest streak is the maximum consecutive run in the available local history.
- Multiple sessions on one day count as one practice day.
- An unfinished or interrupted session does not create a practice day.

Make this logic a pure function and test edge cases including timezone changes, daylight-saving changes, empty history, duplicate sessions on one date, and a missed day.

### 9.4 Goal tracking

- Let the user choose a daily practice goal, such as 3, 5, or 10 minutes.
- Treat this as a personal habit target, not a health prescription.
- Allow the goal to be disabled or changed.
- Do not use guilt-inducing copy for missed goals.

---

## 10. Local reminders and notifications

### 10.1 Implementation

Use `expo-notifications` for local scheduled notifications. Do not create a backend scheduler or push-notification service.

### 10.2 User controls

Allow users to:

- Enable or disable reminders.
- Select a local time.
- Select weekdays.
- Change the schedule.
- Cancel all app reminders.

### 10.3 Behaviour

- Request notification permission only after the user explicitly enables reminders or taps a clear setup action.
- Explain why permission is requested.
- If permission is denied, keep the rest of the application fully functional and show instructions to enable it in device settings.
- Store the reminder settings locally.
- Schedule or cancel the corresponding local notifications when settings change.
- On app launch, reconcile stored reminder preferences with the actual scheduled notification IDs where the platform API permits it.
- Use a gentle, non-urgent reminder message.
- Do not schedule reminders during an active session if it can be reliably detected and safely handled.
- Respect platform notification limits and time-zone/DST behaviour. Check current Expo documentation for exact APIs.

Suggested reminder copy: “A gentle breathing break is ready whenever you are.”

---

## 11. Onboarding, safety, privacy, and data controls

### 11.1 Onboarding

Keep onboarding short. It should explain:

- What the app does: guided breathing practice and relaxation support.
- How to follow the visual guide.
- That users can pause, skip a hold, or stop at any time.
- That breathing should remain comfortable and unforced.
- That data is stored locally on the device and is not synchronised to an account.

Do not require account creation or personal details.

### 11.2 Safety content

Use supportive, non-clinical language. The application may say it supports relaxation or mindful breathing practice. It must not claim to:

- Treat or cure anxiety, panic disorder, insomnia, asthma, or another condition.
- Diagnose a health condition.
- Guarantee that it regulates, resets, heals, or repairs the nervous system.
- Replace professional medical advice or treatment.

Safety guidance:

- Keep each breath comfortable and unforced.
- Do not force deep inhalations or prolonged exhalations.
- Breath holds are optional and skippable.
- Return to normal breathing or stop if dizzy, breathless, uncomfortable, or more anxious.
- Do not encourage users to practise while driving, operating machinery, or in another situation that requires attention.
- Do not encourage competitive breath-holding or maximum-duration challenges.

Keep the safety notice versioned locally so that a future app release can show updated guidance when needed.

### 11.3 Privacy notice

Clearly explain:

- No account is created.
- No user data is sent to an app backend because there is no backend.
- Preferences and practice history are stored on the device.
- Uninstalling the app or clearing its app data may remove locally stored records.
- Device backup/restore behaviour is controlled by the operating system and should not be promised as guaranteed.
- The user can export or clear local data from Settings.

Do not state that data is encrypted unless the implementation actually provides and verifies encryption.

### 11.4 Export local data

Provide an export function that creates a JSON file containing:

- Export schema version and export timestamp.
- Preferences.
- Favourite technique IDs.
- Onboarding/safety notice version.
- Session history.
- Reminder settings (excluding ephemeral platform notification IDs if they are not portable).

Use an Expo-compatible file/share API after confirming it matches the installed SDK. Do not export app-bundled technique catalogue content unless there is a clear need.

### 11.5 Clear local data

Provide a destructive action with a confirmation screen/dialog. Explain that it permanently removes local preferences, favourites, onboarding state, reminders, and session history.

When confirmed:

1. Cancel all scheduled local notifications owned by the app.
2. Clear app-owned AsyncStorage keys only. Do not call a global storage clear that may erase unrelated libraries or app data.
3. Reset in-memory stores to defaults.
4. Return to the appropriate first-launch/onboarding state.
5. Handle partial failures and report a clear result.

---

## 12. Design system and UX direction

### 12.1 Overall design direction

Aim for a premium, quiet, minimal wellness aesthetic:

- Calm backgrounds and restrained gradients.
- Soft, readable typography.
- Generous spacing and a clear visual hierarchy.
- Rounded cards and controls without excessive decoration.
- Muted colours with sufficient text contrast.
- Minimal visual clutter during a session.
- Consistent light and dark themes if both are implemented.

Do not overuse glassmorphism, intense neon gradients, excessive shadows, or unrelated dashboard charts.

### 12.2 Suggested visual language

The reference video suggests:

- A calm central breathing illustration.
- A clear inhale/hold/exhale label.
- A countdown that is easy to read at a glance.
- A triangular path indicator as an optional motif.
- A smooth expanding/contracting motion.

The coding agent should implement the visual using reusable components and design tokens. Use original illustrations or simple vector shapes; do not copy a third-party app's assets.

### 12.3 Accessibility

- Support dynamic text sizing where practical.
- Use accessible labels and roles for controls.
- Ensure buttons have comfortable touch targets.
- Do not communicate phases through colour alone; include text labels.
- Maintain sufficient contrast.
- Support screen readers for phase changes without announcing every animation frame or countdown tick.
- Respect reduced-motion preferences.
- Ensure the session can be followed without sound or haptics.
- Test with iOS VoiceOver and Android TalkBack before release.

---

## 13. Suggested frontend project structure

Adapt to the existing repository rather than forcing a rewrite.

```text
breathing-app/
├── app/
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── explore.tsx
│   │   ├── progress.tsx
│   │   └── settings.tsx
│   ├── techniques/
│   │   └── [slug].tsx
│   └── session/
│       └── [slug].tsx
│
├── src/
│   ├── components/
│   │   ├── breathing/
│   │   ├── cards/
│   │   ├── charts/
│   │   ├── layout/
│   │   └── common/
│   │
│   ├── data/
│   │   └── breathing-techniques.json
│   │
│   ├── domain/
│   │   ├── breathing/
│   │   │   ├── types.ts
│   │   │   ├── sessionEngine.ts
│   │   │   └── sessionEngine.test.ts
│   │   ├── progress/
│   │   │   ├── streaks.ts
│   │   │   └── streaks.test.ts
│   │   └── sessions/
│   │       └── sessionRecord.ts
│   │
│   ├── features/
│   │   ├── home/
│   │   ├── explore/
│   │   ├── technique-details/
│   │   ├── guided-session/
│   │   ├── progress/
│   │   └── settings/
│   │
│   ├── hooks/
│   ├── services/
│   │   ├── techniqueCatalog.service.ts
│   │   ├── session.service.ts
│   │   ├── progress.service.ts
│   │   ├── reminder.service.ts
│   │   └── export.service.ts
│   │
│   ├── stores/
│   │   ├── preferences.store.ts
│   │   ├── favorites.store.ts
│   │   ├── session.store.ts
│   │   ├── history.store.ts
│   │   └── onboarding.store.ts
│   │
│   ├── storage/
│   │   ├── storageKeys.ts
│   │   ├── asyncStorageAdapter.ts
│   │   ├── migrations.ts
│   │   └── repositories/
│   │       ├── preferences.repository.ts
│   │       ├── favorites.repository.ts
│   │       ├── sessions.repository.ts
│   │       ├── onboarding.repository.ts
│   │       └── reminders.repository.ts
│   │
│   ├── theme/
│   ├── types/
│   └── utils/
│
├── docs/
│   ├── DECISIONS.md
│   └── IMPLEMENTATION_CHECKLIST.md
│
├── assets/
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

Avoid empty folders and unnecessary abstractions. Create modules when implementing the relevant feature.

---

## 14. Error handling and edge cases

Handle these situations explicitly:

- Catalogue JSON is invalid or contains duplicate IDs.
- A requested technique slug does not exist.
- Persisted JSON is malformed or from an older schema version.
- AsyncStorage reads or writes fail.
- The app is backgrounded during a session.
- The app is terminated during a session.
- The user taps pause/resume/end repeatedly.
- A timer callback arrives after a session has already ended.
- A hold phase is skipped.
- A session ends just before or just after a cycle boundary.
- The device clock changes during a session.
- Notification permission is denied or revoked.
- A scheduled notification no longer exists on the operating system.
- The user changes the device timezone.
- A local data export fails or is cancelled.
- The user clears local data while notifications are scheduled.

Never allow a stale timer callback to complete or save a session twice. Use session IDs and lifecycle guards.

---

## 15. Testing requirements

### 15.1 Unit tests

Test pure domain logic:

- Catalogue schema validation.
- Duplicate technique ID/slug detection.
- Phase ordering and duration validation.
- Session engine start/pause/resume/end.
- Phase transition at exact boundaries.
- Hold skipping.
- Cycle counting.
- Target-duration completion at a cycle boundary.
- Prevention of duplicate completion.
- Elapsed-time handling when the UI interval is delayed.
- Streak calculations.
- Local day-key calculations.
- Storage migrations.
- Persisted-data validation and fallback defaults.

### 15.2 Component tests

Test:

- Home screen displays bundled featured techniques.
- Catalogue filters/search return the expected items.
- Technique detail shows phase instructions and safety notes.
- Session screen shows the current phase and countdown.
- Pause and resume controls update the engine state.
- Skip-hold is visible only for a skippable hold phase.
- Completion screen appears once.
- Settings update preferences and persist them.
- Empty progress state appears when there is no history.
- Storage errors produce a recoverable UI state.

### 15.3 Device/manual tests

Test on both iOS and Android where possible:

- Fresh install and first launch.
- Airplane mode during all core flows.
- App background/foreground during a session.
- Device lock/unlock during a session.
- Process termination and relaunch during a session.
- Notification permission allowed and denied.
- Local reminder time and weekday schedule.
- Reduced motion and screen reader usage.
- Small screen and large text settings.
- Export and clear data.

### 15.4 Definition of testable behaviour

The timer must be tested with an injected fake clock, not by making tests wait several minutes. UI tests may mock the engine. At least one manual test on a physical device should verify that the session remains coherent when the app is backgrounded and resumed.

---

## 16. Implementation phases and acceptance criteria

The agent must implement one phase at a time. Do not start the next phase until the current phase's checks pass and the implementation summary is provided.

### Phase 0 — Repository inspection and project foundation

Tasks:

- Inspect the existing Expo project and report the structure.
- Confirm the installed Expo SDK, TypeScript configuration, navigation, and current dependencies.
- Confirm whether AsyncStorage, Zustand, Reanimated, Expo Notifications, and test tooling are already installed.
- Propose any dependency changes before applying them.
- Remove backend/auth references only if present and only after reporting their usage and confirming they are not needed by other app modules.
- Create `docs/DECISIONS.md` and `docs/IMPLEMENTATION_CHECKLIST.md`.
- Update README with the local-only architecture and development commands.

Acceptance criteria:

- The application still starts successfully.
- No unrelated functionality is removed.
- The product architecture is documented.
- No backend or authentication code is added.

### Phase 1 — Domain types and bundled catalogue

Tasks:

- Create TypeScript catalogue types.
- Create the Zod schema.
- Add the initial `breathing-techniques.json` with the four initial techniques.
- Implement `techniqueCatalogService`.
- Add validation for unique IDs/slugs, phases, durations, holds, categories, and versions.
- Add unit tests.

Acceptance criteria:

- All initial techniques load from the JSON file.
- Explore/detail data has one source of truth.
- Invalid JSON data is caught with a useful diagnostic.
- No network request is used to load techniques.

### Phase 2 — Local storage foundation

Tasks:

- Add or verify AsyncStorage.
- Create namespaced keys and typed repositories.
- Add storage schema metadata and migration runner.
- Add preference, favourites, onboarding, history, and reminder settings models.
- Add safe defaults, parsing validation, and storage error handling.
- Add unit tests for repositories and migrations.

Acceptance criteria:

- Data survives app restarts.
- App starts correctly with empty storage.
- Invalid stored JSON does not crash the app.
- Each repository is independently testable.
- No screen accesses AsyncStorage directly.

### Phase 3 — App shell, navigation, and design foundation

Tasks:

- Implement or adapt the app navigation structure.
- Add theme tokens, typography, spacing, reusable buttons/cards, and common layout components.
- Build Home, Explore, Progress, and Settings screen shells.
- Add onboarding and the local-data/privacy explanation.
- Add loading, empty, and error states.

Acceptance criteria:

- All main screens are navigable.
- Layout works on supported screen sizes.
- No authentication or network dependency exists.
- Accessibility labels are present on primary controls.

### Phase 4 — Catalogue and technique details UI

Tasks:

- Build technique catalogue cards.
- Add category filters/search if included in MVP.
- Add favourites.
- Build technique details screen.
- Show phase diagrams/sequences and technique-specific safety notes.
- Connect all screens to the bundled catalogue service.

Acceptance criteria:

- Catalogue and details are fully data-driven.
- Favourite selection persists across launches.
- Unknown technique slugs show a friendly not-found state.
- Breath-hold techniques are clearly identified.

### Phase 5 — Breathing session engine

Tasks:

- Implement the pure session state machine and clock abstraction.
- Implement phase transition and countdown calculations.
- Implement pause, resume, end, and skippable holds.
- Implement target-duration completion at a cycle boundary.
- Add app-background auto-pause and process-restart interruption handling.
- Add comprehensive engine unit tests.

Acceptance criteria:

- Timer does not depend on network connectivity.
- Delayed UI intervals do not cause timer drift.
- Phase and animation state share one source of truth.
- Sessions cannot be completed or saved twice.
- Breath holds can be skipped.
- Backgrounding pauses the session.

### Phase 6 — Guided session UI and animation

Tasks:

- Build the immersive breathing session screen.
- Add central expand/contract visualisation.
- Add optional triangular path indicator inspired by the reference video.
- Add phase label, instruction, countdown, and session progress.
- Add pause/resume/end controls.
- Add optional sound/haptic cues only if approved and compatible.
- Add reduced-motion fallback.

Acceptance criteria:

- Visual state follows the engine state.
- Session is usable without audio or haptics.
- The user can stop at any time.
- Text and countdown remain clear and accessible.
- No flashing or overly aggressive animation is used.

### Phase 7 — Session history and progress

Tasks:

- Save completed and user-ended session records locally.
- Add history list and empty state.
- Calculate total sessions and practice duration.
- Implement weekly activity and streak calculations.
- Add a daily goal preference if included.
- Add tests for metrics and timezone behaviour.

Acceptance criteria:

- History survives app restarts.
- Statistics are calculated from actual stored records.
- Interrupted sessions are not counted as completed.
- Streak definition matches the documented rules.

### Phase 8 — Reminders, export, and privacy controls

Tasks:

- Add local reminder configuration UI.
- Implement permission request and notification scheduling/cancellation.
- Reconcile reminder state at app startup.
- Add local JSON export.
- Add clear-all-data flow with confirmation.
- Ensure all app-owned notifications are cancelled when data is cleared.

Acceptance criteria:

- Reminders work without a backend.
- Permission denial does not block other features.
- Export contains the documented local data and schema version.
- Clear-data removes only app-owned keys and scheduled notifications.

### Phase 9 — QA and release readiness

Tasks:

- Run lint, typecheck, tests, and Expo project checks.
- Test on iOS and Android.
- Test airplane mode and app lifecycle behaviour.
- Test accessibility and reduced motion.
- Check app permissions and remove unused permissions.
- Review copy for unsupported health claims.
- Update README and implementation checklist.

Acceptance criteria:

- All automated checks pass.
- No runtime backend/auth dependency remains.
- Main flows work offline.
- No known critical session timer or persistence bugs remain.
- Known limitations are documented.

---

## 17. Definition of done for the local-only MVP

The frontend MVP is ready for product review when:

- [ ] App launches without account creation or authentication.
- [ ] Core features work in airplane mode.
- [ ] Breathing techniques are loaded from bundled JSON.
- [ ] Catalogue data is validated and typed.
- [ ] The user can view technique details and safety notes.
- [ ] The user can start a session with a selected duration.
- [ ] The local engine drives phase transitions and countdowns.
- [ ] The breathing visualisation follows the same engine state.
- [ ] The user can pause, resume, skip optional holds, and end a session.
- [ ] Backgrounding automatically pauses the active session.
- [ ] Completed session history persists locally.
- [ ] Progress and streaks are calculated from local records.
- [ ] Preferences and favourites persist locally.
- [ ] Local reminders work when permission is granted.
- [ ] Notification denial does not break the app.
- [ ] The user can export local data.
- [ ] The user can clear app-owned local data.
- [ ] Empty, loading, and error states are implemented.
- [ ] Accessibility and reduced-motion behaviour are addressed.
- [ ] Automated tests pass and device testing is documented.

---

## 18. Expected deliverables from the coding agent

At completion, the repository should contain:

1. A working Expo React Native application.
2. A bundled and validated breathing-technique JSON catalogue.
3. A typed catalogue service.
4. A local AsyncStorage persistence layer with versioned keys and migrations.
5. A local breathing-session engine with deterministic tests.
6. Home, Explore, Technique Details, Guided Session, Progress, and Settings screens.
7. Local session history and progress calculations.
8. Optional local reminders.
9. Local export and clear-data controls.
10. README with setup, scripts, architecture, and limitations.
11. `docs/DECISIONS.md` and `docs/IMPLEMENTATION_CHECKLIST.md`.
12. Automated test coverage for the core domain and storage behaviours.

---

## 19. First task to give the agent

Do not ask the agent to implement all phases at once. Start with this prompt:

```text
Read BREATHING_APP_FRONTEND_AGENT_GUIDE.md completely. Treat it as the source of truth for the local-only breathing application.

Start with Phase 0 only.

First inspect the current repository, existing Expo SDK, package manager, navigation, dependencies, state management, and Git status. Do not modify files until you have summarised the repository and proposed the smallest required changes.

Product constraints:
- React Native + Expo + TypeScript.
- No backend, no authentication, no Clerk, no Supabase, no Prisma, no Express.
- No remote API or cloud synchronisation.
- Breathing techniques come from bundled frontend JSON.
- User preferences, favourites, and session history are stored locally using the approved local persistence layer.
- Core functionality must work offline.

Implement only the approved Phase 0 tasks. Do not start Phase 1 or later. Do not upgrade the Expo SDK or replace existing libraries without explaining why and getting approval.

At the end, report files changed, commands run, test results, remaining decisions, and the exact next phase.
```

After reviewing Phase 0, instruct the agent to proceed one phase at a time.

---

## 20. Official documentation to consult during implementation

The agent must verify current instructions for the exact installed versions rather than relying on copied snippets:

- Expo documentation: https://docs.expo.dev/
- Expo Router: https://docs.expo.dev/router/introduction/
- Expo Notifications: https://docs.expo.dev/versions/latest/sdk/notifications/
- React Native AsyncStorage: https://react-native-async-storage.github.io/async-storage/
- React Native Reanimated: https://docs.swmansion.com/react-native-reanimated/
- Zustand: https://zustand.docs.pmnd.rs/getting-started/introduction
- Zod: https://zod.dev/
- React Native AppState: https://reactnative.dev/docs/appstate

These references are implementation references only. They do not introduce a backend dependency.

---

## 21. Final architecture decision summary

| Decision | Final choice |
|---|---|
| Application | React Native + Expo |
| Language | TypeScript |
| Backend | None |
| Authentication | None |
| User accounts | None |
| Database service | None |
| Breathing catalogue | Bundled JSON in frontend |
| Catalogue validation | Zod + TypeScript types |
| Persistent local storage | AsyncStorage behind repositories |
| State management | Zustand or existing project state manager |
| Timer | Local timestamp-based session engine |
| Animation | Reanimated or compatible existing animation solution |
| Reminders | Expo local notifications |
| Progress | Calculated from local session records |
| Offline support | Built into the architecture |
| Cloud sync | Not included |
| User data ownership | Stored on the user's device |

**The central principle:** The application should be fully usable without an account, server, or internet connection. The bundled JSON catalogue defines the available breathing practices; the local session engine runs the experience; and the local persistence layer stores only the user's preferences and practice history.
