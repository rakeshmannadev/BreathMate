import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { CalmCard } from '@/components/common/CalmCard';
import { useAppTheme } from '@/hooks/use-app-theme';
import { updateAndApplyReminderSettings } from '@/services/reminder.service';
import {
  type ReminderSettings,
  createDefaultReminderSettings,
  storageRepositories,
} from '@/storage';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

const TIME_PRESETS = ['08:00', '12:30', '18:00', '20:00', '21:30'] as const;
const MORNING_TIME_PRESETS = ['07:00', '08:00', '09:00'] as const;
const WEEKDAYS: { day: number; label: string }[] = [
  { day: 0, label: 'Sun' },
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
];

export function ReminderSettingsCard() {
  const theme = useAppTheme();
  const [settings, setSettings] = useState<ReminderSettings>(() =>
    createDefaultReminderSettings('')
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    let active = true;
    void storageRepositories.reminders.get().then((res) => {
      if (active && res.ok) {
        setSettings(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const applyPatch = async (patch: {
    enabled?: boolean;
    localTime?: string;
    weekdays?: number[];
    morningEnabled?: boolean;
    morningTime?: string;
    skipIfPracticedToday?: boolean;
  }) => {
    setStatusMessage(null);
    setPermissionDenied(false);
    const result = await updateAndApplyReminderSettings(patch);
    setSettings(result.settings);
    if (result.permissionDenied) {
      setPermissionDenied(true);
    }
    if (!result.ok && result.error) {
      setStatusMessage(result.error);
    }
  };

  const toggleWeekday = (day: number) => {
    const exists = settings.weekdays.includes(day);
    const nextWeekdays = exists
      ? settings.weekdays.filter((d) => d !== day)
      : [...settings.weekdays, day].sort((a, b) => a - b);
    void applyPatch({ weekdays: nextWeekdays });
  };

  return (
    <CalmCard>
      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Daily reminders
          </Text>
          <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
            Optional local device reminders. Permission is only requested when
            enabled.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Toggle daily breathing reminders"
          value={settings.enabled}
          onValueChange={(value) => void applyPatch({ enabled: value })}
          trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
          thumbColor={settings.enabled ? theme.accentText : theme.textSecondary}
        />
      </View>

      {permissionDenied ? (
        <View
          style={[
            styles.noticeBox,
            { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
            Notifications are currently disabled in system settings. Enable
            notifications for Keep Breathing in your device settings to receive
            reminders.
          </Text>
        </View>
      ) : statusMessage ? (
        <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
          {statusMessage}
        </Text>
      ) : null}

      <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
        Reminder time
      </Text>
      <View style={styles.chipsRow}>
        {TIME_PRESETS.map((time) => {
          const selected = settings.localTime === time;
          return (
            <Pressable
              key={time}
              accessibilityRole="button"
              accessibilityLabel={`Reminder time ${time}`}
              accessibilityState={{ selected }}
              onPress={() => void applyPatch({ localTime: time })}
              style={[
                styles.chip,
                {
                  backgroundColor: selected
                    ? theme.accentSoft
                    : theme.surfaceElevated,
                  borderColor: selected ? theme.accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipLabel,
                  { color: selected ? theme.accent : theme.text },
                ]}
              >
                {time}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
        Weekdays
      </Text>
      <View style={styles.chipsRow}>
        {WEEKDAYS.map(({ day, label }) => {
          const selected = settings.weekdays.includes(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`Reminder weekday ${label}`}
              accessibilityState={{ selected }}
              onPress={() => toggleWeekday(day)}
              style={[
                styles.dayChip,
                {
                  backgroundColor: selected
                    ? theme.accentSoft
                    : theme.surfaceElevated,
                  borderColor: selected ? theme.accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipLabel,
                  { color: selected ? theme.accent : theme.text },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={[styles.subLabel, { color: theme.text }]}>
            Morning intention anchor
          </Text>
          <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
            Add a second gentle morning nudge to start the day calmly.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Toggle morning breathing reminder"
          value={Boolean(settings.morningEnabled)}
          onValueChange={(value) => void applyPatch({ morningEnabled: value })}
          trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
          thumbColor={
            settings.morningEnabled ? theme.accentText : theme.textSecondary
          }
        />
      </View>

      {settings.morningEnabled ? (
        <View style={styles.chipsRow}>
          {MORNING_TIME_PRESETS.map((time) => {
            const selected = (settings.morningTime ?? '08:00') === time;
            return (
              <Pressable
                key={time}
                accessibilityRole="button"
                accessibilityLabel={`Morning reminder time ${time}`}
                accessibilityState={{ selected }}
                onPress={() => void applyPatch({ morningTime: time })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipLabel,
                    { color: selected ? theme.accent : theme.text },
                  ]}
                >
                  {time}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={[styles.subLabel, { color: theme.text }]}>
            Human-friendly nudges
          </Text>
          <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
            Rotate Mochi’s messages and open your recommended session directly.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Toggle smart reminder behavior"
          value={settings.skipIfPracticedToday ?? true}
          onValueChange={(value) =>
            void applyPatch({ skipIfPracticedToday: value })
          }
          trackColor={{ false: theme.surfaceMuted, true: theme.accent }}
          thumbColor={
            (settings.skipIfPracticedToday ?? true)
              ? theme.accentText
              : theme.textSecondary
          }
        />
      </View>
    </CalmCard>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: AppSpacing.md,
  },
  switchText: {
    flex: 1,
    gap: AppSpacing.xs,
  },
  sectionTitle: {
    ...AppTypography.subtitle,
  },
  sectionBody: {
    ...AppTypography.caption,
  },
  subLabel: {
    ...AppTypography.label,
    marginTop: AppSpacing.xs,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.xs,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.md,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChip: {
    minHeight: 40,
    minWidth: 42,
    borderRadius: AppRadii.md,
    borderWidth: 1,
    paddingHorizontal: AppSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: {
    ...AppTypography.label,
  },
  noticeBox: {
    borderRadius: AppRadii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.sm,
  },
  noticeText: {
    ...AppTypography.caption,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: AppSpacing.xs,
  },
});
