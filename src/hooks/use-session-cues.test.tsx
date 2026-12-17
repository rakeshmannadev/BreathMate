import { render } from '@testing-library/react-native';
import { useAudioPlayer } from 'expo-audio';

import type {
  SessionEngineStatus,
  SessionSnapshot,
} from '@/domain/breathing/sessionEngine';
import {
  computeAlignedAudioTime,
  computeAlignedPlaybackRate,
  computePhaseVolume,
  shouldLoopPhaseAudio,
  useSessionCues,
  useSessionLifecycleSounds,
} from '@/hooks/use-session-cues';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';
import { usePreferencesStore } from '@/stores/preferences.store';

const fourSevenEight =
  techniqueCatalogService.getTechniqueBySlug('four-seven-eight')!;

function makeSnapshot(
  phaseIndex: number,
  overrides: Partial<{
    status: SessionEngineStatus;
    phaseElapsedSeconds: number;
  }> = {}
): SessionSnapshot {
  const phase = fourSevenEight.cycle.phases[phaseIndex];
  const phaseElapsedSeconds = overrides.phaseElapsedSeconds ?? 0;
  return {
    sessionId: 'cues-test-1',
    status: overrides.status ?? 'running',
    techniqueId: fourSevenEight.id,
    techniqueSlug: fourSevenEight.slug,
    phaseIndex,
    phase,
    phaseType: phase.type,
    phaseDurationSeconds: phase.durationSeconds,
    phaseElapsedSeconds,
    phaseRemainingSeconds: Math.max(
      0,
      phase.durationSeconds - phaseElapsedSeconds
    ),
    phaseProgress: Math.min(1, phaseElapsedSeconds / phase.durationSeconds),
    elapsedSeconds: phaseElapsedSeconds,
    targetDurationSeconds: 180,
    completedCycles: 0,
    cycleProgress: 0,
    canSkipCurrentPhase: phase.isSkippable === true,
    startedAtIso: '2026-12-15T12:00:00.000Z',
    endedAtIso: null,
  };
}

function makeMockPlayer(duration = 6) {
  return {
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn().mockResolvedValue(undefined),
    setPlaybackRate: jest.fn(),
    duration,
    currentTime: 0,
    playing: false,
    loop: false,
    volume: 1,
    shouldCorrectPitch: false,
  };
}

function Harness({ snapshot }: { snapshot: SessionSnapshot | null }) {
  useSessionCues(snapshot);
  return null;
}

function LifecycleHarness({
  snapshot,
  countdownSeconds,
}: {
  snapshot: SessionSnapshot | null;
  countdownSeconds: number | null;
}) {
  useSessionLifecycleSounds(snapshot, countdownSeconds);
  return null;
}

describe('useSessionCues', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('computes looping, playback rates, aligned times, and fade-out volume', () => {
    // Shorter audio than phase -> loop at 1.0x
    expect(shouldLoopPhaseAudio(3, 4)).toBe(true);
    expect(computeAlignedPlaybackRate(3, 4)).toBe(1);
    expect(computeAlignedAudioTime(3.5, 4, 3)).toBeCloseTo(0.5);

    // Longer audio than phase -> no loop, speed up up to 2.0x
    expect(shouldLoopPhaseAudio(6, 4)).toBe(false);
    expect(computeAlignedPlaybackRate(6, 4)).toBe(1.5);
    expect(computeAlignedPlaybackRate(12, 4)).toBe(2);
    expect(computeAlignedAudioTime(2, 4, 6)).toBe(3);

    // Fade-out over last 0.4s of 4s phase
    expect(computePhaseVolume(2.0, 4)).toBe(1);
    expect(computePhaseVolume(0.2, 4)).toBeCloseTo(0.5);
    expect(computePhaseVolume(0, 4)).toBe(0);
  });

  it('loops shorter inhale audio and fades out smoothly before next phase', async () => {
    const players = [
      makeMockPlayer(3), // inhale: 3s audio in 4s phase -> loop = true, rate = 1
      makeMockPlayer(7), // hold: 7s audio in 7s phase -> loop = false, rate = 1
      makeMockPlayer(6), // exhale: 6s audio in 8s phase -> loop = true, rate = 1
    ];
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = players[idx % 3];
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: true,
        hapticsEnabled: false,
      },
    });

    const { rerender } = await render(<Harness snapshot={makeSnapshot(0)} />);
    expect(players[0].loop).toBe(true);
    expect(players[0].volume).toBe(1);
    expect(players[0].play).toHaveBeenCalledTimes(1);

    // Near end of 4s inhale (3.8s elapsed -> 0.2s remaining -> volume ~0.5)
    await rerender(
      <Harness
        snapshot={makeSnapshot(0, {
          phaseElapsedSeconds: 3.8,
        })}
      />
    );
    expect(players[0].volume).toBeCloseTo(0.5);

    // Transition to hold resets inhale loop & volume
    await rerender(<Harness snapshot={makeSnapshot(1)} />);
    expect(players[0].pause).toHaveBeenCalled();
    expect(players[0].loop).toBe(false);
    expect(players[0].volume).toBe(1);
    expect(players[1].loop).toBe(true);
    expect(players[1].play).toHaveBeenCalledTimes(1);

    await rerender(<Harness snapshot={makeSnapshot(2)} />);
    expect(players[1].pause).toHaveBeenCalled();
    expect(players[2].loop).toBe(true);
    expect(players[2].play).toHaveBeenCalledTimes(1);
  });

  it('immediately pauses all audio when paused and resumes at aligned time', async () => {
    const players = [makeMockPlayer(3), makeMockPlayer(7), makeMockPlayer(6)];
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = players[idx % 3];
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: true,
        hapticsEnabled: false,
      },
    });

    const { rerender } = await render(<Harness snapshot={makeSnapshot(0)} />);
    expect(players[0].play).toHaveBeenCalledTimes(1);

    await rerender(
      <Harness
        snapshot={makeSnapshot(0, {
          status: 'paused',
          phaseElapsedSeconds: 3.5,
        })}
      />
    );
    expect(players[0].pause).toHaveBeenCalled();
    expect(players[0].loop).toBe(false);

    // Resume mid-phase (3.5s into 4s phase -> 0.5s into 3s looped audio)
    await rerender(
      <Harness
        snapshot={makeSnapshot(0, {
          status: 'running',
          phaseElapsedSeconds: 3.5,
        })}
      />
    );
    expect(players[0].seekTo).toHaveBeenLastCalledWith(0.5);
    expect(players[0].play).toHaveBeenCalledTimes(2);
    expect(players[0].loop).toBe(true);
  });

  it('immediately stops and resets all audio when session ends', async () => {
    const players = [makeMockPlayer(3), makeMockPlayer(7), makeMockPlayer(6)];
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = players[idx % 3];
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: true,
        hapticsEnabled: false,
      },
    });

    const { rerender } = await render(<Harness snapshot={makeSnapshot(0)} />);
    expect(players[0].play).toHaveBeenCalledTimes(1);

    players[0].currentTime = 2;
    await rerender(
      <Harness
        snapshot={makeSnapshot(0, {
          status: 'ended-early',
          phaseElapsedSeconds: 1.5,
        })}
      />
    );
    expect(players[0].pause).toHaveBeenCalled();
    expect(players[0].loop).toBe(false);
    expect(players[0].volume).toBe(1);
    expect(players[0].seekTo).toHaveBeenLastCalledWith(0);
    expect(players[1].pause).not.toHaveBeenCalled();
    expect(players[2].pause).not.toHaveBeenCalled();
  });

  it('restarts playback via software loop fallback if player stops at EOF mid-phase', async () => {
    const players = [makeMockPlayer(3), makeMockPlayer(7), makeMockPlayer(6)];
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = players[idx % 3];
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: true,
        hapticsEnabled: false,
      },
    });

    const { rerender } = await render(<Harness snapshot={makeSnapshot(0)} />);
    expect(players[0].play).toHaveBeenCalledTimes(1);

    // Simulate player reaching EOF at 3.0s while 1.0s of inhale remains
    players[0].playing = false;
    players[0].currentTime = 2.95;

    await rerender(
      <Harness
        snapshot={makeSnapshot(0, {
          phaseElapsedSeconds: 3.0,
        })}
      />
    );
    expect(players[0].seekTo).toHaveBeenLastCalledWith(0);
    expect(players[0].play).toHaveBeenCalledTimes(2);
  });

  it('does not play sound cues when soundEnabled is false', async () => {
    const player = makeMockPlayer(3);
    (useAudioPlayer as jest.Mock).mockReturnValue(player);

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: false,
        hapticsEnabled: false,
      },
    });

    await render(<Harness snapshot={makeSnapshot(0)} />);
    expect(player.play).not.toHaveBeenCalled();
  });

  it('plays timer_countdown.mp3 during countdown and end.mp3 when session ends', async () => {
    const countdownPlayer = makeMockPlayer(3);
    const endPlayer = makeMockPlayer(2);
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = idx % 2 === 0 ? countdownPlayer : endPlayer;
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: true,
      },
    });

    const { rerender } = await render(
      <LifecycleHarness snapshot={null} countdownSeconds={3} />
    );
    expect(countdownPlayer.play).toHaveBeenCalledTimes(1);
    expect(endPlayer.play).not.toHaveBeenCalled();

    // Countdown continues -> does not re-trigger play
    await rerender(<LifecycleHarness snapshot={null} countdownSeconds={2} />);
    expect(countdownPlayer.play).toHaveBeenCalledTimes(1);

    // Session starts -> countdown stops, running does not play end sound
    await rerender(
      <LifecycleHarness
        snapshot={makeSnapshot(0, { status: 'running' })}
        countdownSeconds={null}
      />
    );
    expect(countdownPlayer.pause).toHaveBeenCalled();
    expect(endPlayer.play).not.toHaveBeenCalled();

    // User ends session -> end.mp3 plays once
    await rerender(
      <LifecycleHarness
        snapshot={makeSnapshot(0, { status: 'ended-early' })}
        countdownSeconds={null}
      />
    );
    expect(endPlayer.play).toHaveBeenCalledTimes(1);
  });

  it('does not play countdown or end sounds when soundEnabled is false', async () => {
    const countdownPlayer = makeMockPlayer(3);
    const endPlayer = makeMockPlayer(2);
    let idx = 0;
    (useAudioPlayer as jest.Mock).mockImplementation(() => {
      const player = idx % 2 === 0 ? countdownPlayer : endPlayer;
      idx += 1;
      return player;
    });

    usePreferencesStore.setState({
      preferences: {
        ...usePreferencesStore.getState().preferences,
        soundEnabled: false,
      },
    });

    const { rerender } = await render(
      <LifecycleHarness snapshot={null} countdownSeconds={3} />
    );
    expect(countdownPlayer.play).not.toHaveBeenCalled();

    await rerender(
      <LifecycleHarness
        snapshot={makeSnapshot(0, { status: 'running' })}
        countdownSeconds={null}
      />
    );
    await rerender(
      <LifecycleHarness
        snapshot={makeSnapshot(0, { status: 'ended-early' })}
        countdownSeconds={null}
      />
    );
    expect(endPlayer.play).not.toHaveBeenCalled();
  });
});
