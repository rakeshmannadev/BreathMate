import { fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import type { SessionSnapshot } from '@/domain/breathing/sessionEngine';
import { GuidedSessionView } from '@/features/guided-session/GuidedSessionView';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';

const fourSevenEight =
  techniqueCatalogService.getTechniqueBySlug('four-seven-eight')!;

function makeSnapshot(
  overrides: Partial<SessionSnapshot> = {}
): SessionSnapshot {
  const inhalePhase = fourSevenEight.cycle.phases[0];
  return {
    sessionId: 's-ui-1',
    status: 'running',
    techniqueId: fourSevenEight.id,
    techniqueSlug: fourSevenEight.slug,
    phaseIndex: 0,
    phase: inhalePhase,
    phaseType: inhalePhase.type,
    phaseDurationSeconds: inhalePhase.durationSeconds,
    phaseElapsedSeconds: 1,
    phaseRemainingSeconds: 3,
    phaseProgress: 0.25,
    elapsedSeconds: 1,
    targetDurationSeconds: 180,
    completedCycles: 0,
    cycleProgress: 0.1,
    canSkipCurrentPhase: false,
    startedAtIso: '2026-12-15T12:00:00.000Z',
    endedAtIso: null,
    ...overrides,
  };
}

describe('GuidedSessionView', () => {
  it('renders pre-start state and invokes onBegin', async () => {
    const onBegin = jest.fn();
    const { getByText, getByRole } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={null}
        hapticsEnabled={true}
        onBegin={onBegin}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(getByText('READY TO PRACTICE')).toBeTruthy();
    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    await fireEvent.press(
      getByRole('button', { name: 'Begin 4-7-8 Breathing session' })
    );
    expect(onBegin).toHaveBeenCalledTimes(1);
  });

  it('shows Skip hold only when current phase is skippable', async () => {
    const onSkipHold = jest.fn();
    const { queryByRole, rerender } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ canSkipCurrentPhase: false })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={onSkipHold}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(
      queryByRole('button', { name: 'Skip optional breath hold' })
    ).toBeNull();

    const holdPhase = fourSevenEight.cycle.phases[1];
    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          phaseIndex: 1,
          phase: holdPhase,
          phaseType: 'hold',
          phaseDurationSeconds: 7,
          phaseRemainingSeconds: 6,
          canSkipCurrentPhase: true,
        })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={onSkipHold}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />
    );

    const skipButton = queryByRole('button', {
      name: 'Skip optional breath hold',
    });
    expect(skipButton).toBeTruthy();
    await fireEvent.press(skipButton!);
    expect(onSkipHold).toHaveBeenCalledTimes(1);
  });

  it('switches between Pause and Resume and renders completion summary', async () => {
    const onPause = jest.fn();
    const onResume = jest.fn();
    const onClose = jest.fn();

    const { getByRole, getByText, rerender } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: 'running' })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={onPause}
        onResume={onResume}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={onClose}
      />
    );

    await fireEvent.press(
      getByRole('button', { name: 'Pause breathing session' })
    );
    expect(onPause).toHaveBeenCalledTimes(1);

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: 'paused' })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={onPause}
        onResume={onResume}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={onClose}
      />
    );

    expect(getByText(/Session paused/i)).toBeTruthy();
    await fireEvent.press(
      getByRole('button', { name: 'Resume breathing session' })
    );
    expect(onResume).toHaveBeenCalledTimes(1);

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          status: 'completed',
          elapsedSeconds: 190,
          completedCycles: 10,
        })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={onPause}
        onResume={onResume}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={onClose}
      />
    );

    expect(getByText('SESSION COMPLETE')).toBeTruthy();
    expect(getByText('03:10')).toBeTruthy();
    expect(getByText('10')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Finish and return' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports reduced motion fallback cleanly', async () => {
    const spy = jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValueOnce(true);

    const { getByText, queryByTestId } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot()}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(getByText('Reduced motion active')).toBeTruthy();
    expect(queryByTestId('triangle-orbit-dot')).toBeNull();
    spy.mockRestore();
  });
});
