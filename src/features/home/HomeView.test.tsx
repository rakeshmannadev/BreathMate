import { fireEvent, render } from '@testing-library/react-native';

import { HomeView } from '@/features/home/HomeView';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import type { BreathingSessionRecord } from '@/storage/models';

const sampleSessions: BreathingSessionRecord[] = [
  {
    id: 's1',
    techniqueId: 'technique-gentle-paced-v1',
    techniqueSlug: 'gentle-paced-breathing',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Gentle Paced Breathing',
    status: 'completed',
    plannedDurationSeconds: 300,
    actualDurationSeconds: 300,
    completedCycles: 37,
    startedAt: '2026-12-16T08:00:00.000Z',
    endedAt: '2026-12-16T08:05:00.000Z',
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey: '2026-12-16',
  },
  {
    id: 's2',
    techniqueId: 'technique-extended-exhale-v1',
    techniqueSlug: 'extended-exhale',
    techniqueVersion: 1,
    techniqueNameSnapshot: 'Extended Exhale',
    status: 'ended-early',
    plannedDurationSeconds: 180,
    actualDurationSeconds: 70,
    completedCycles: 7,
    startedAt: '2026-12-15T20:00:00.000Z',
    endedAt: '2026-12-15T20:01:10.000Z',
    timezoneAtStart: 'Asia/Kolkata',
    localDayKey: '2026-12-15',
  },
];

describe('HomeView', () => {
  const techniques = techniqueCatalogService.getAllTechniques();

  it('renders the Stitch mood, Mochi, featured, and catalog sections with user name and initial mood', async () => {
    const { getByText, getAllByText } = await render(
      <HomeView
        sessions={[]}
        techniques={techniques}
        favoriteTechniques={[]}
        dailyGoalMinutes={5}
        defaultDurationMinutes={3}
        todayKey="2026-12-16"
        currentHour={9}
        userName="Maya"
        userAge={26}
        initialMood="Anxious"
        onStartSession={jest.fn()}
        onOpenTechnique={jest.fn()}
        onToggleFavorite={jest.fn()}
        onOpenProgress={jest.fn()}
        onOpenExplore={jest.fn()}
      />
    );

    expect(getByText('Hello, Maya!')).toBeTruthy();
    expect(getByText('How do you feel today?')).toBeTruthy();
    expect(getByText('Recommended for Anxious')).toBeTruthy();
    expect(getByText('Breathing catalog')).toBeTruthy();
    expect(getAllByText('Extended Exhale').length).toBeGreaterThanOrEqual(1);
  });

  it('supports mood, catalog, progress, and begin-session actions', async () => {
    const onStartSession = jest.fn();
    const onOpenTechnique = jest.fn();
    const onOpenProgress = jest.fn();

    const { getByText, getAllByText, getByRole } = await render(
      <HomeView
        sessions={sampleSessions}
        techniques={techniques}
        favoriteTechniques={[]}
        dailyGoalMinutes={5}
        defaultDurationMinutes={3}
        todayKey="2026-12-16"
        currentHour={21}
        onStartSession={onStartSession}
        onOpenTechnique={onOpenTechnique}
        onToggleFavorite={jest.fn()}
        onOpenProgress={onOpenProgress}
        onOpenExplore={jest.fn()}
      />
    );

    expect(getByText('Hello!')).toBeTruthy();
    expect(getByText('How do you feel today?')).toBeTruthy();
    expect(getByText('Breathing catalog')).toBeTruthy();
    expect(getAllByText('4-7-8 Breathing').length).toBeGreaterThanOrEqual(1);

    await fireEvent.press(getByRole('button', { name: 'Calm' }));
    expect(getByText(/Nice and steady/)).toBeTruthy();
    expect(getByText('Recommended for Calm')).toBeTruthy();

    await fireEvent.press(
      getByRole('button', { name: 'Begin session' })
    );
    expect(onStartSession).toHaveBeenCalledWith('gentle-paced-breathing', 3, {
      moodBefore: 'Calm',
    });

    await fireEvent.press(getByRole('button', { name: 'Focused' }));
    expect(getByText('Recommended for Focused')).toBeTruthy();
    await fireEvent.press(
      getByRole('button', { name: 'Begin session' })
    );
    expect(onStartSession).toHaveBeenCalledWith('box-breathing', 3, {
      moodBefore: 'Focused',
    });

    await fireEvent.press(
      getByRole('button', { name: 'Quick 60s Calm reset' })
    );
    expect(onStartSession).toHaveBeenCalledWith('extended-exhale', 1, {
      moodBefore: 'Focused',
      quickStart: true,
    });

    await fireEvent.press(
      getByRole('button', { name: 'Open progress' })
    );
    expect(onOpenProgress).toHaveBeenCalledTimes(1);
  });
});
