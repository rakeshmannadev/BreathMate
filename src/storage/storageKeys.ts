export const STORAGE_KEYS = {
  STORAGE_META: '@breathing-app/storage-meta',
  PREFERENCES: '@breathing-app/preferences:v1',
  FAVORITES: '@breathing-app/favorites:v1',
  ONBOARDING: '@breathing-app/onboarding:v1',
  SESSIONS: '@breathing-app/sessions:v1',
  REMINDER_SETTINGS: '@breathing-app/reminder-settings:v1',
  ACTIVE_SESSION: '@breathing-app/active-session:v1',
  PROGRAMS: '@breathing-app/programs:v1',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const APP_OWNED_STORAGE_KEYS: readonly string[] = [
  STORAGE_KEYS.STORAGE_META,
  STORAGE_KEYS.PREFERENCES,
  STORAGE_KEYS.FAVORITES,
  STORAGE_KEYS.ONBOARDING,
  STORAGE_KEYS.SESSIONS,
  STORAGE_KEYS.REMINDER_SETTINGS,
  STORAGE_KEYS.ACTIVE_SESSION,
  STORAGE_KEYS.PROGRAMS,
  `${STORAGE_KEYS.STORAGE_META}:corrupt-backup`,
  `${STORAGE_KEYS.PREFERENCES}:corrupt-backup`,
  `${STORAGE_KEYS.FAVORITES}:corrupt-backup`,
  `${STORAGE_KEYS.ONBOARDING}:corrupt-backup`,
  `${STORAGE_KEYS.SESSIONS}:corrupt-backup`,
  `${STORAGE_KEYS.REMINDER_SETTINGS}:corrupt-backup`,
  `${STORAGE_KEYS.ACTIVE_SESSION}:corrupt-backup`,
  `${STORAGE_KEYS.PROGRAMS}:corrupt-backup`,
];
