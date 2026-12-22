import {
  type NotificationsClient,
  reconcileRemindersOnStartup,
  updateAndApplyReminderSettings,
} from '@/services/reminder.service';
import {
  createAppStorageRepositories,
  createInMemoryStorage,
} from '@/storage';

function createMockNotifications(
  overrides: Partial<NotificationsClient> = {}
): NotificationsClient {
  return {
    getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    requestPermissionsAsync: jest
      .fn()
      .mockResolvedValue({ status: 'granted' }),
    scheduleNotificationAsync: jest.fn().mockResolvedValue('notif-1'),
    getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
    cancelAllScheduledNotificationsAsync: jest
      .fn()
      .mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('reminder.service', () => {
  const fixedNow = () => '2026-12-15T12:00:00.000Z';

  it('schedules weekly notifications with 1-based Expo weekdays when permission is granted', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);
    const notifications = createMockNotifications();

    const result = await updateAndApplyReminderSettings(
      { enabled: true, localTime: '08:30', weekdays: [0, 3] },
      { notifications, remindersRepo: repos.reminders, platformOs: 'ios' }
    );

    expect(result.ok).toBe(true);
    expect(result.settings.enabled).toBe(true);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(notifications.scheduleNotificationAsync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        trigger: expect.objectContaining({ weekday: 1, hour: 8, minute: 30 }),
      })
    );
    expect(notifications.scheduleNotificationAsync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        trigger: expect.objectContaining({ weekday: 4, hour: 8, minute: 30 }),
      })
    );
  });

  it('handles denied permission gracefully and keeps reminders disabled', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);
    const notifications = createMockNotifications({
      getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
      requestPermissionsAsync: jest
        .fn()
        .mockResolvedValue({ status: 'denied' }),
    });

    const result = await updateAndApplyReminderSettings(
      { enabled: true },
      { notifications, remindersRepo: repos.reminders, platformOs: 'android' }
    );

    expect(result.ok).toBe(false);
    expect(result.permissionDenied).toBe(true);
    expect(result.settings.enabled).toBe(false);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels all scheduled notifications when disabled', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);
    const notifications = createMockNotifications();

    await updateAndApplyReminderSettings(
      { enabled: true, weekdays: [1] },
      { notifications, remindersRepo: repos.reminders, platformOs: 'ios' }
    );
    const disabled = await updateAndApplyReminderSettings(
      { enabled: false },
      { notifications, remindersRepo: repos.reminders, platformOs: 'ios' }
    );

    expect(disabled.ok).toBe(true);
    expect(disabled.settings.enabled).toBe(false);
    expect(
      notifications.cancelAllScheduledNotificationsAsync
    ).toHaveBeenCalled();
  });

  it('reconciles missing scheduled notifications on startup and disables if permission revoked', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);
    await repos.reminders.update({
      enabled: true,
      localTime: '20:00',
      weekdays: [1, 5],
    });

    const notifications = createMockNotifications({
      getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
    });

    await reconcileRemindersOnStartup({
      notifications,
      remindersRepo: repos.reminders,
      platformOs: 'ios',
    });
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);

    const revokedNotifications = createMockNotifications({
      getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
    });
    await reconcileRemindersOnStartup({
      notifications: revokedNotifications,
      remindersRepo: repos.reminders,
      platformOs: 'ios',
    });
    expect((await repos.reminders.get()).data.enabled).toBe(false);
  });

  it('schedules morning and evening anchors with deep-link session data', async () => {
    const storage = createInMemoryStorage();
    const repos = createAppStorageRepositories(storage, fixedNow);
    const notifications = createMockNotifications();

    const result = await updateAndApplyReminderSettings(
      {
        enabled: true,
        localTime: '20:00',
        weekdays: [1],
        morningEnabled: true,
        morningTime: '08:00',
      },
      { notifications, remindersRepo: repos.reminders, platformOs: 'ios' }
    );

    expect(result.ok).toBe(true);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(notifications.scheduleNotificationAsync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        content: expect.objectContaining({
          data: { slug: 'four-seven-eight', quickStart: '1' },
        }),
        trigger: expect.objectContaining({ hour: 20, minute: 0 }),
      })
    );
    expect(notifications.scheduleNotificationAsync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        content: expect.objectContaining({
          data: { slug: 'gentle-paced-breathing', quickStart: '1' },
        }),
        trigger: expect.objectContaining({ hour: 8, minute: 0 }),
      })
    );
  });
});
