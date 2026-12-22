import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  type ReminderSettings,
  type RemindersRepository,
  storageRepositories,
} from '@/storage';

export const REMINDER_NOTIFICATION_TITLE = 'Keep Breathing';
export const REMINDER_NOTIFICATION_BODY =
  'A gentle breathing break is ready whenever you are.';

const MORNING_MESSAGES = [
  'Good morning — 3 calm breaths with Mochi before the day begins.',
  'Start steady today. Your morning breathing spot is ready.',
  'One quiet minute of Gentle Paced Breathing sets the tone.',
] as const;

const EVENING_MESSAGES = [
  'Mochi saved your calm spot — ready for a gentle unwind?',
  'Long day? Slow your pulse with 3 minutes of 4-7-8 breathing.',
  'Drop your shoulders and take a soft evening exhale.',
  'A gentle breathing break is ready whenever you are.',
] as const;

export function getReminderCopyForSlot(
  slot: 'morning' | 'evening',
  weekday: number
): { title: string; body: string; slug: string } {
  if (slot === 'morning') {
    return {
      title: 'Morning Breathing · Keep Breathing',
      body: MORNING_MESSAGES[weekday % MORNING_MESSAGES.length],
      slug: 'gentle-paced-breathing',
    };
  }
  return {
    title: REMINDER_NOTIFICATION_TITLE,
    body: EVENING_MESSAGES[weekday % EVENING_MESSAGES.length],
    slug: 'four-seven-eight',
  };
}

export interface NotificationsClient {
  getPermissionsAsync: () => Promise<{ status: string }>;
  requestPermissionsAsync: () => Promise<{ status: string }>;
  scheduleNotificationAsync: (
    request: Notifications.NotificationRequestInput
  ) => Promise<string>;
  getAllScheduledNotificationsAsync: () => Promise<{ identifier: string }[]>;
  cancelAllScheduledNotificationsAsync: () => Promise<void>;
}

const defaultNotificationsClient: NotificationsClient = {
  getPermissionsAsync: () => Notifications.getPermissionsAsync(),
  requestPermissionsAsync: () => Notifications.requestPermissionsAsync(),
  scheduleNotificationAsync: (request) =>
    Notifications.scheduleNotificationAsync(request),
  getAllScheduledNotificationsAsync: () =>
    Notifications.getAllScheduledNotificationsAsync(),
  cancelAllScheduledNotificationsAsync: () =>
    Notifications.cancelAllScheduledNotificationsAsync(),
};

export interface ReminderActionResult {
  ok: boolean;
  permissionDenied?: boolean;
  settings: ReminderSettings;
  error?: string;
}

export interface ReminderServiceDeps {
  notifications?: NotificationsClient;
  remindersRepo?: RemindersRepository;
  platformOs?: string;
}

function parseLocalTime(localTime: string): { hour: number; minute: number } {
  const [hStr, mStr] = localTime.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  return {
    hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 20,
    minute: Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : 0,
  };
}

async function scheduleSlot(
  client: NotificationsClient,
  weekdays: readonly number[],
  localTime: string,
  slot: 'morning' | 'evening'
): Promise<string | undefined> {
  const { hour, minute } = parseLocalTime(localTime);
  let firstId: string | undefined;
  for (const weekday of weekdays) {
    const copy = getReminderCopyForSlot(slot, weekday);
    // Expo WeeklyTriggerInput uses 1 = Sunday .. 7 = Saturday
    const id = await client.scheduleNotificationAsync({
      content: {
        title: copy.title,
        body: copy.body,
        data: { slug: copy.slug, quickStart: '1' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: weekday + 1,
        hour,
        minute,
      },
    });
    if (!firstId) {
      firstId = id;
    }
  }
  return firstId;
}

async function scheduleForSettings(
  client: NotificationsClient,
  settings: ReminderSettings
): Promise<string | undefined> {
  const weekdays =
    settings.weekdays.length > 0 ? settings.weekdays : [0, 1, 2, 3, 4, 5, 6];

  const primaryId = await scheduleSlot(
    client,
    weekdays,
    settings.localTime,
    'evening'
  );
  if (settings.morningEnabled) {
    await scheduleSlot(
      client,
      weekdays,
      settings.morningTime ?? '08:00',
      'morning'
    );
  }
  return primaryId;
}

export async function cancelAllAppReminders(
  deps: ReminderServiceDeps = {}
): Promise<void> {
  const platformOs = deps.platformOs ?? Platform.OS;
  if (platformOs === 'web') return;

  const client = deps.notifications ?? defaultNotificationsClient;
  try {
    await client.cancelAllScheduledNotificationsAsync();
  } catch {
    // Best-effort cancellation.
  }
}

export async function updateAndApplyReminderSettings(
  patch: {
    enabled?: boolean;
    localTime?: string;
    weekdays?: number[];
    morningEnabled?: boolean;
    morningTime?: string;
    skipIfPracticedToday?: boolean;
  },
  deps: ReminderServiceDeps = {}
): Promise<ReminderActionResult> {
  const repo = deps.remindersRepo ?? storageRepositories.reminders;
  const client = deps.notifications ?? defaultNotificationsClient;
  const platformOs = deps.platformOs ?? Platform.OS;

  const currentResult = await repo.get();
  const nextSettings: ReminderSettings = {
    ...currentResult.data,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  if (!nextSettings.enabled) {
    await cancelAllAppReminders(deps);
    const saved = await repo.update({
      enabled: false,
      localTime: nextSettings.localTime,
      weekdays: nextSettings.weekdays,
      morningEnabled: nextSettings.morningEnabled,
      morningTime: nextSettings.morningTime,
      skipIfPracticedToday: nextSettings.skipIfPracticedToday,
      notificationId: undefined,
    });
    return {
      ok: saved.ok,
      settings: saved.data,
      error: saved.error,
    };
  }

  if (platformOs === 'web') {
    const saved = await repo.update({
      enabled: false,
      localTime: nextSettings.localTime,
      weekdays: nextSettings.weekdays,
      morningEnabled: nextSettings.morningEnabled,
      morningTime: nextSettings.morningTime,
      skipIfPracticedToday: nextSettings.skipIfPracticedToday,
      notificationId: undefined,
    });
    return {
      ok: false,
      settings: saved.data,
      error: 'Local notifications are only supported on iOS and Android.',
    };
  }

  try {
    const existingPerm = await client.getPermissionsAsync();
    let finalStatus = existingPerm.status;
    if (finalStatus !== 'granted') {
      const requested = await client.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== 'granted') {
      await cancelAllAppReminders(deps);
      const saved = await repo.update({
        enabled: false,
        localTime: nextSettings.localTime,
        weekdays: nextSettings.weekdays,
        notificationId: undefined,
      });
      return {
        ok: false,
        permissionDenied: true,
        settings: saved.data,
        error:
          'Notification permission was not granted. You can enable it in your device settings.',
      };
    }

    await client.cancelAllScheduledNotificationsAsync();
    const notificationId = await scheduleForSettings(client, nextSettings);
    const saved = await repo.update({
      enabled: true,
      localTime: nextSettings.localTime,
      weekdays: nextSettings.weekdays,
      morningEnabled: nextSettings.morningEnabled,
      morningTime: nextSettings.morningTime,
      skipIfPracticedToday: nextSettings.skipIfPracticedToday,
      notificationId,
    });

    return {
      ok: saved.ok,
      settings: saved.data,
      error: saved.error,
    };
  } catch (err) {
    return {
      ok: false,
      settings: currentResult.data,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to schedule local reminders.',
    };
  }
}

export async function reconcileRemindersOnStartup(
  deps: ReminderServiceDeps = {}
): Promise<void> {
  const platformOs = deps.platformOs ?? Platform.OS;
  if (platformOs === 'web') return;

  const repo = deps.remindersRepo ?? storageRepositories.reminders;
  const client = deps.notifications ?? defaultNotificationsClient;

  const currentResult = await repo.get();
  if (!currentResult.ok || !currentResult.data.enabled) {
    return;
  }

  try {
    const perm = await client.getPermissionsAsync();
    if (perm.status !== 'granted') {
      await repo.update({ enabled: false, notificationId: undefined });
      return;
    }

    const scheduled = await client.getAllScheduledNotificationsAsync();
    if (scheduled.length === 0) {
      const notificationId = await scheduleForSettings(
        client,
        currentResult.data
      );
      await repo.update({ notificationId });
    }
  } catch {
    // Non-fatal startup reconciliation.
  }
}
