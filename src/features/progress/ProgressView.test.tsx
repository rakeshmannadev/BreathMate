import { fireEvent, render } from '@testing-library/react-native';

import { ProgressView } from '@/features/progress/ProgressView';
import type { BreathingSessionRecord } from '@/storage/models';

const sampleSessions: BreathingSessionRecord[] = [
  {
    id: 's1',
    techniqueId: 'technique-gentle-paced-v1',
    techniqueSlug: 'gentle-paced-breathing',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Gentle Paced Breathing',
    status: 'completed',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 184,
    completedCycles: 23,
    startedAt: '2026-12-15T09:00:00.000Z',
    endedAt: '2026-12-15T09:03:04.000Z',
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey: '2026-12-15',
  },
  {
    id: 's2',
    techniqueId: 'technique-four-seven-eight-v1',
    techniqueSlug: 'four-seven-eight',
    techniqueVersion: 1,
    techniqueNameSnapshot: '4-7-8 Breathing',
    status: 'ended-early',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 40,
    completedCycles: 2,
    startedAt: '2026-12-14T09:00:00.000Z',
    endedAt: '2026-12-14T09:00:40.000Z',
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey: '2026-12-14',
  },
];

describe('ProgressView', () => {
  it('renders empty state when there is no history', async () => {
    const onBrowse = jest.fn();
    const { getByText, getByRole } = await render(
      <ProgressView
        sessions={[]}
        loading={false}
        error={null}
        todayKey="2026-12-15"
        onBrowseTechniques={onBrowse}
      />
    );

    expect(getByText('No sessions recorded yet')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Browse techniques' }));
    expect(onBrowse).toHaveBeenCalledTimes(1);
  });

  it('renders totals, streaks, weekly chart, and recent session history', async () => {
    const { getByText } = await render(
      <ProgressView
        sessions={sampleSessions}
        loading={false}
        error={null}
        todayKey="2026-12-15"
        onBrowseTechniques={jest.fn()}
      />
    );

    expect(getByText('Completed sessions')).toBeTruthy();
    expect(getByText('3m 4s')).toBeTruthy();
    expect(getByText('Last 7 days')).toBeTruthy();
    expect(getByText('Gentle Paced Breathing')).toBeTruthy();
    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    expect(getByText('Completed')).toBeTruthy();
    expect(getByText('Ended early')).toBeTruthy();
  });
});
