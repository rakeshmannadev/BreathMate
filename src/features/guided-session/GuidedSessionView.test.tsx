import { fireEvent, render } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import type { SessionSnapshot } from "@/domain/breathing/sessionEngine";
import { GuidedSessionView } from "@/features/guided-session/GuidedSessionView";
import { techniqueCatalogService } from "@/services/techniqueCatalog.service";

const fourSevenEight =
  techniqueCatalogService.getTechniqueBySlug("four-seven-eight")!;

function makeSnapshot(
  overrides: Partial<SessionSnapshot> = {},
): SessionSnapshot {
  const inhalePhase = fourSevenEight.cycle.phases[0];
  return {
    sessionId: "s-ui-1",
    status: "running",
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
    startedAtIso: "2026-12-15T12:00:00.000Z",
    endedAtIso: null,
    ...overrides,
  };
}

describe("GuidedSessionView", () => {
  it("renders pre-start state and invokes onBegin", async () => {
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
      />,
    );

    expect(getByText("READY TO PRACTICE")).toBeTruthy();
    expect(getByText("4-7-8 Breathing")).toBeTruthy();
    await fireEvent.press(
      getByRole("button", { name: "Begin 4-7-8 Breathing session" }),
    );
    expect(onBegin).toHaveBeenCalledTimes(1);
  });

  it("allows toggling haptics, sound cues, and customizing duration before beginning", async () => {
    const onToggleHaptics = jest.fn();
    const onToggleSound = jest.fn();
    const onChangeMinutes = jest.fn();

    const { getByLabelText, getByRole } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={null}
        hapticsEnabled={true}
        soundEnabled={false}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
        onToggleHaptics={onToggleHaptics}
        onToggleSound={onToggleSound}
        onChangeMinutes={onChangeMinutes}
      />,
    );

    await fireEvent(getByLabelText("Toggle sound cues"), "valueChange", true);
    expect(onToggleSound).toHaveBeenCalledWith(true);

    await fireEvent(getByLabelText("Toggle haptic cues"), "valueChange", false);
    expect(onToggleHaptics).toHaveBeenCalledWith(false);

    await fireEvent.press(getByRole("button", { name: "Increase duration" }));
    expect(onChangeMinutes).toHaveBeenCalledWith(4);

    await fireEvent.press(getByRole("button", { name: "Decrease duration" }));
    expect(onChangeMinutes).toHaveBeenCalledWith(2);

    await fireEvent.press(getByRole("button", { name: "5 minute duration" }));
    expect(onChangeMinutes).toHaveBeenCalledWith(5);
  });

  it("renders the 3s get-ready countdown and supports cancelling", async () => {
    const onCancelCountdown = jest.fn();
    const { getByText, getByRole } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={null}
        hapticsEnabled={true}
        countdownSeconds={3}
        onBegin={jest.fn()}
        onCancelCountdown={onCancelCountdown}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(getByText("GET READY")).toBeTruthy();
    expect(getByText("3")).toBeTruthy();
    expect(getByText("Settle into a comfortable position…")).toBeTruthy();

    await fireEvent.press(getByRole("button", { name: "Cancel countdown" }));
    expect(onCancelCountdown).toHaveBeenCalledTimes(1);
  });

  it("shows Skip hold only when current phase is skippable", async () => {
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
      />,
    );

    expect(
      queryByRole("button", { name: "Skip optional breath hold" }),
    ).toBeNull();

    const holdPhase = fourSevenEight.cycle.phases[1];
    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          phaseIndex: 1,
          phase: holdPhase,
          phaseType: "hold",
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
      />,
    );

    const skipButton = queryByRole("button", {
      name: "Skip optional breath hold",
    });
    expect(skipButton).toBeTruthy();
    await fireEvent.press(skipButton!);
    expect(onSkipHold).toHaveBeenCalledTimes(1);
  });

  it("switches between Pause and Resume and renders completion summary", async () => {
    const onPause = jest.fn();
    const onResume = jest.fn();
    const onClose = jest.fn();

    const { getByRole, getByText, rerender } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: "running" })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={onPause}
        onResume={onResume}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={onClose}
      />,
    );

    await fireEvent.press(
      getByRole("button", { name: "Pause breathing session" }),
    );
    expect(onPause).toHaveBeenCalledTimes(1);

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: "paused" })}
        hapticsEnabled={false}
        onBegin={jest.fn()}
        onPause={onPause}
        onResume={onResume}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={onClose}
      />,
    );

    expect(getByText(/Session paused/i)).toBeTruthy();
    await fireEvent.press(
      getByRole("button", { name: "Resume breathing session" }),
    );
    expect(onResume).toHaveBeenCalledTimes(1);

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          status: "completed",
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
      />,
    );

    expect(getByText("Session complete")).toBeTruthy();
    expect(getByText("03:10")).toBeTruthy();
    expect(getByText("10")).toBeTruthy();
    await fireEvent.press(getByRole("button", { name: "Back to home" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("supports reduced motion fallback cleanly", async () => {
    const spy = jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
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
      />,
    );

    expect(getByText("Reduced motion active")).toBeTruthy();
    expect(queryByTestId("triangle-orbit-dot")).toBeNull();
    spy.mockRestore();
  });

  it("allows muting and unmuting sound during an active session", async () => {
    const spy = jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(false);
    const onToggleSound = jest.fn();
    const { getByRole, getByText, rerender } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: "running" })}
        hapticsEnabled={true}
        soundEnabled={true}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
        onToggleSound={onToggleSound}
      />,
    );

    expect(getByText("Sound on")).toBeTruthy();
    await fireEvent.press(getByRole("button", { name: "Mute sound" }));
    expect(onToggleSound).toHaveBeenCalledWith(false);

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({ status: "running" })}
        hapticsEnabled={true}
        soundEnabled={false}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
        onToggleSound={onToggleSound}
      />,
    );

    expect(getByText("Muted")).toBeTruthy();
    await fireEvent.press(getByRole("button", { name: "Unmute sound" }));
    expect(onToggleSound).toHaveBeenCalledWith(true);
    spy.mockRestore();
  });

  it("captures post-session mood check-in and shows mood shift feedback", async () => {
    const onSelectMoodAfter = jest.fn();
    const { getByRole, getByTestId, getByText, rerender } = await render(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          status: "completed",
          elapsedSeconds: 180,
          completedCycles: 9,
        })}
        hapticsEnabled={false}
        moodBefore="Stressed"
        moodAfter={null}
        onSelectMoodAfter={onSelectMoodAfter}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(getByTestId("session-complete-confetti")).toBeTruthy();
    expect(getByText("How do you feel now?")).toBeTruthy();
    await fireEvent.press(getByRole("button", { name: "Feeling Calm now" }));
    expect(onSelectMoodAfter).toHaveBeenCalledWith("Calm");

    await rerender(
      <GuidedSessionView
        technique={fourSevenEight}
        plannedMinutes={3}
        snapshot={makeSnapshot({
          status: "completed",
          elapsedSeconds: 180,
          completedCycles: 9,
        })}
        hapticsEnabled={false}
        moodBefore="Stressed"
        moodAfter="Calm"
        onSelectMoodAfter={onSelectMoodAfter}
        onBegin={jest.fn()}
        onPause={jest.fn()}
        onResume={jest.fn()}
        onSkipHold={jest.fn()}
        onEnd={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(getByText(/Stressed → Calm/)).toBeTruthy();
  });
});
