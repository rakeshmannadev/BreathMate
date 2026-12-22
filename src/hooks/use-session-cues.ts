import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";

import type { SessionSnapshot } from "@/domain/breathing/sessionEngine";
import type { BreathingPhaseType } from "@/domain/breathing/types";
import { computeCueEnvelopeVolume } from "@/hooks/audioMix";
import type { AudioMixMode } from "@/storage/models";
import { usePreferencesStore } from "@/stores/preferences.store";

const INHALE_SOUND = require("../../assets/sounds/inhale.mp3");
const HOLD_SOUND = require("../../assets/sounds/hold.mp3");
const EXHALE_SOUND = require("../../assets/sounds/exhale.mp3");
const COUNTDOWN_SOUND = require("../../assets/sounds/timer_countdown.mp3");
const END_SOUND = require("../../assets/sounds/end.mp3");
const SUCCESS_SOUND = require("../../assets/sounds/success.mp3");

const MAX_PLAYBACK_RATE = 2.0;
const FADE_OUT_MAX_SECONDS = 0.4;
const AUDIO_UPDATE_INTERVAL_MS = 200;

type AudioPlayerLike = ReturnType<typeof useAudioPlayer>;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function shouldLoopPhaseAudio(
  audioDurationSeconds: number,
  phaseDurationSeconds: number,
): boolean {
  if (!Number.isFinite(phaseDurationSeconds) || phaseDurationSeconds <= 0) {
    return false;
  }
  if (!Number.isFinite(audioDurationSeconds) || audioDurationSeconds <= 0) {
    return true;
  }
  return true;
}
export function computeAlignedPlaybackRate(
  audioDurationSeconds: number,
  phaseDurationSeconds: number,
): number {
  if (
    !Number.isFinite(audioDurationSeconds) ||
    audioDurationSeconds <= 0 ||
    !Number.isFinite(phaseDurationSeconds) ||
    phaseDurationSeconds <= 0
  ) {
    return 1;
  }
  // When audio is shorter than the phase, loop at 1.0x instead of slowing it down.
  if (shouldLoopPhaseAudio(audioDurationSeconds, phaseDurationSeconds)) {
    return 1;
  }
  return clamp(
    audioDurationSeconds / phaseDurationSeconds,
    1,
    MAX_PLAYBACK_RATE,
  );
}

export function computeAlignedAudioTime(
  phaseElapsedSeconds: number,
  phaseDurationSeconds: number,
  audioDurationSeconds: number,
): number {
  if (
    !Number.isFinite(audioDurationSeconds) ||
    audioDurationSeconds <= 0 ||
    !Number.isFinite(phaseDurationSeconds) ||
    phaseDurationSeconds <= 0
  ) {
    return 0;
  }
  const safeElapsed = Math.max(0, phaseElapsedSeconds);
  if (shouldLoopPhaseAudio(audioDurationSeconds, phaseDurationSeconds)) {
    return safeElapsed % audioDurationSeconds;
  }
  const progress = clamp(safeElapsed / phaseDurationSeconds, 0, 1);
  return clamp(progress * audioDurationSeconds, 0, audioDurationSeconds);
}

export function computePhaseVolume(
  phaseRemainingSeconds: number,
  phaseDurationSeconds: number,
): number {
  if (
    !Number.isFinite(phaseRemainingSeconds) ||
    !Number.isFinite(phaseDurationSeconds) ||
    phaseDurationSeconds <= 0
  ) {
    return 1;
  }
  if (phaseRemainingSeconds <= 0) {
    return 0;
  }
  const fadeWindow = Math.min(
    FADE_OUT_MAX_SECONDS,
    phaseDurationSeconds * 0.25,
  );
  if (fadeWindow > 0 && phaseRemainingSeconds < fadeWindow) {
    return clamp(phaseRemainingSeconds / fadeWindow, 0, 1);
  }
  return 1;
}

function safePause(player: AudioPlayerLike): void {
  try {
    player.pause?.();
  } catch {
    // Ignore pause errors on unloaded/unsupported platforms.
  }
}

function safeSeekTo(player: AudioPlayerLike, seconds: number): Promise<void> {
  try {
    const result = player.seekTo?.(seconds);
    if (result && typeof result.then === "function") {
      return result.catch(() => {
        // Ignore seek errors on unloaded/unsupported platforms.
      });
    }
  } catch {
    // Ignore seek errors on unloaded/unsupported platforms.
  }
  return Promise.resolve();
}

function safeSetVolume(player: AudioPlayerLike, volume: number): void {
  try {
    if ("volume" in player) {
      player.volume = volume;
    }
  } catch {
    // Ignore volume errors on unsupported platforms.
  }
}

function safeSetLoop(player: AudioPlayerLike, loop: boolean): void {
  try {
    if ("loop" in player) {
      player.loop = loop;
    }
  } catch {
    // Ignore loop errors on unsupported platforms.
  }
}

function safeApplyPlaybackRate(player: AudioPlayerLike, rate: number): void {
  try {
    if ("shouldCorrectPitch" in player) {
      player.shouldCorrectPitch = true;
    }
    if (Math.abs(rate - 1) > 0.01) {
      player.setPlaybackRate?.(rate);
    } else if (
      typeof player.playbackRate === "number" &&
      Math.abs(player.playbackRate - 1) > 0.01
    ) {
      player.setPlaybackRate?.(1);
    }
  } catch {
    // Ignore rate errors on unsupported platforms.
  }
}

function safePlayAligned(
  player: AudioPlayerLike,
  phaseElapsedSeconds: number,
  phaseRemainingSeconds: number,
  phaseDurationSeconds: number,
  isCancelled: () => boolean,
  options: {
    initialVolume: number;
    shouldLoop: boolean;
  },
): boolean {
  const duration =
    typeof player.duration === "number" && player.duration > 0
      ? player.duration
      : 0;
  const targetTime = computeAlignedAudioTime(
    phaseElapsedSeconds,
    phaseDurationSeconds,
    duration,
  );
  const currentTime =
    typeof player.currentTime === "number" ? player.currentTime : 0;
  const needsSeek = targetTime > 0.05 || currentTime > 0.05;
  const rate = computeAlignedPlaybackRate(duration, phaseDurationSeconds);

  const startPlayback = () => {
    if (isCancelled()) return;
    try {
      safeSetLoop(player, options.shouldLoop);
      safeSetVolume(player, options.initialVolume);
      player.play();
      if (duration > 0) {
        safeApplyPlaybackRate(player, rate);
      }
    } catch {
      // Ignore playback errors in silent/unsupported environments.
    }
  };

  if (needsSeek) {
    void safeSeekTo(player, targetTime).then(startPlayback);
  } else {
    startPlayback();
  }

  return duration > 0;
}

export interface UseSessionCuesOptions {
  mixMode?: AudioMixMode;
  hasAmbient?: boolean;
}

export function useSessionCues(
  snapshot: SessionSnapshot | null,
  options: UseSessionCuesOptions = {},
): void {
  const hapticsEnabled = usePreferencesStore(
    (s) => s.preferences.hapticsEnabled,
  );
  const soundEnabled = usePreferencesStore((s) => s.preferences.soundEnabled);
  const mixMode: AudioMixMode = options.mixMode ?? "cues-only";
  const hasAmbient = options.hasAmbient ?? false;
  const isTransitionLeadInOnly = hasAmbient && mixMode === "balanced";
  const cuesSilencedByMix = hasAmbient && mixMode === "ambient-only";

  const inhalePlayer = useAudioPlayer(INHALE_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });
  const holdPlayer = useAudioPlayer(HOLD_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });
  const exhalePlayer = useAudioPlayer(EXHALE_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });

  const lastPhaseKeyRef = useRef<string | null>(null);
  const wasPausedRef = useRef(false);
  const configuredForPhaseRef = useRef(false);
  const lastVolumeRef = useRef<number>(1);
  const activePlayerRef = useRef<AudioPlayerLike | null>(null);
  const playbackGenerationRef = useRef(0);
  const loopRestartingRef = useRef(false);

  const stopAllPlayers = useCallback(
    (resetPosition: boolean) => {
      playbackGenerationRef.current += 1;
      loopRestartingRef.current = false;
      const allPlayers = [inhalePlayer, holdPlayer, exhalePlayer];
      for (const player of allPlayers) {
        if (player.playing || activePlayerRef.current === player) {
          safePause(player);
        }
        safeSetLoop(player, false);
        safeSetVolume(player, 1);
        const currentTime =
          typeof player.currentTime === "number" ? player.currentTime : 0;
        if (resetPosition && currentTime > 0.05) {
          void safeSeekTo(player, 0);
        }
      }
      activePlayerRef.current = null;
      configuredForPhaseRef.current = false;
      lastVolumeRef.current = 1;
    },
    [exhalePlayer, holdPlayer, inhalePlayer],
  );

  // Ensure audio stops immediately if the session screen unmounts.
  useEffect(() => {
    return () => {
      stopAllPlayers(true);
    };
  }, [stopAllPlayers]);

  useEffect(() => {
    if (!snapshot || snapshot.status !== "running") {
      if (snapshot?.status === "paused") {
        stopAllPlayers(false);
        wasPausedRef.current = true;
      } else {
        stopAllPlayers(true);
        lastPhaseKeyRef.current = null;
        wasPausedRef.current = false;
      }
      return;
    }

    const playerByPhase: Record<BreathingPhaseType, AudioPlayerLike> = {
      inhale: inhalePlayer,
      hold: holdPlayer,
      exhale: exhalePlayer,
      rest: holdPlayer,
    };
    const currentPlayer = playerByPhase[snapshot.phaseType];
    const phaseKey = `${snapshot.sessionId}:${snapshot.completedCycles}:${snapshot.phaseIndex}`;
    const isNewPhase = lastPhaseKeyRef.current !== phaseKey;

    if (isNewPhase) {
      lastPhaseKeyRef.current = phaseKey;
      wasPausedRef.current = false;
      configuredForPhaseRef.current = false;
      loopRestartingRef.current = false;
      lastVolumeRef.current = 1;

      AccessibilityInfo.announceForAccessibility(
        `${snapshot.phase.shortInstruction ?? snapshot.phaseType}. ${snapshot.phase.instruction}`,
      );

      if (hapticsEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
          () => {
            // Ignore on platforms without haptic hardware (e.g. web/simulators).
          },
        );
      }

      if (!soundEnabled || cuesSilencedByMix) {
        stopAllPlayers(true);
        return;
      }

      // Stop any other phase player before starting the new phase cue.
      for (const player of [inhalePlayer, holdPlayer, exhalePlayer]) {
        if (player !== currentPlayer) {
          if (player.playing || activePlayerRef.current === player) {
            safePause(player);
          }
          safeSetLoop(player, false);
          safeSetVolume(player, 1);
          const currentTime =
            typeof player.currentTime === "number" ? player.currentTime : 0;
          if (currentTime > 0.05) {
            void safeSeekTo(player, 0);
          }
        }
      }

      const initialVolume = computeCueEnvelopeVolume({
        phaseElapsedSeconds: snapshot.phaseElapsedSeconds,
        phaseRemainingSeconds: snapshot.phaseRemainingSeconds,
        phaseDurationSeconds: snapshot.phaseDurationSeconds,
        hasAmbient,
        mixMode,
      });
      lastVolumeRef.current = initialVolume;

      const generation = ++playbackGenerationRef.current;
      configuredForPhaseRef.current = safePlayAligned(
        currentPlayer,
        snapshot.phaseElapsedSeconds,
        snapshot.phaseRemainingSeconds,
        snapshot.phaseDurationSeconds,
        () => playbackGenerationRef.current !== generation,
        {
          initialVolume,
          shouldLoop: !isTransitionLeadInOnly,
        },
      );
      activePlayerRef.current = currentPlayer;
      return;
    }

    // Same phase continuing: handle sound toggle, mix change, resume from pause, or envelope fade.
    if (!soundEnabled || cuesSilencedByMix) {
      if (activePlayerRef.current) {
        stopAllPlayers(true);
      }
      return;
    }

    const targetVolume = computeCueEnvelopeVolume({
      phaseElapsedSeconds: snapshot.phaseElapsedSeconds,
      phaseRemainingSeconds: snapshot.phaseRemainingSeconds,
      phaseDurationSeconds: snapshot.phaseDurationSeconds,
      hasAmbient,
      mixMode,
    });

    if (wasPausedRef.current) {
      wasPausedRef.current = false;
      loopRestartingRef.current = false;
      if (isTransitionLeadInOnly && targetVolume <= 0) {
        return;
      }
      lastVolumeRef.current = targetVolume;
      const generation = ++playbackGenerationRef.current;
      configuredForPhaseRef.current = safePlayAligned(
        currentPlayer,
        snapshot.phaseElapsedSeconds,
        snapshot.phaseRemainingSeconds,
        snapshot.phaseDurationSeconds,
        () => playbackGenerationRef.current !== generation,
        {
          initialVolume: targetVolume,
          shouldLoop: !isTransitionLeadInOnly,
        },
      );
      activePlayerRef.current = currentPlayer;
      return;
    }

    // In balanced transition-only mode, pause cleanly once the soft lead-in finishes fading out.
    if (isTransitionLeadInOnly && targetVolume <= 0.005) {
      if (currentPlayer.playing || activePlayerRef.current === currentPlayer) {
        safeSetVolume(currentPlayer, 0);
        safePause(currentPlayer);
        activePlayerRef.current = null;
        lastVolumeRef.current = 0;
      }
      return;
    }

    const duration =
      typeof currentPlayer.duration === "number" && currentPlayer.duration > 0
        ? currentPlayer.duration
        : 0;
    if (duration > 0 && !configuredForPhaseRef.current) {
      safeSetLoop(currentPlayer, !isTransitionLeadInOnly);
      safeApplyPlaybackRate(
        currentPlayer,
        computeAlignedPlaybackRate(duration, snapshot.phaseDurationSeconds),
      );
      configuredForPhaseRef.current = true;
    }

    // Software loop fallback only when looping across full phase.
    const currentTime =
      typeof currentPlayer.currentTime === "number"
        ? currentPlayer.currentTime
        : 0;
    if (
      !isTransitionLeadInOnly &&
      duration > 0 &&
      snapshot.phaseRemainingSeconds > 0.2 &&
      !currentPlayer.playing &&
      currentTime >= Math.max(0.2, duration - 0.25) &&
      !loopRestartingRef.current
    ) {
      loopRestartingRef.current = true;
      const generation = playbackGenerationRef.current;
      void safeSeekTo(currentPlayer, 0).then(() => {
        loopRestartingRef.current = false;
        if (playbackGenerationRef.current !== generation) return;
        try {
          safeSetLoop(currentPlayer, true);
          currentPlayer.play();
        } catch {
          // Ignore playback errors.
        }
      });
    }

    if (
      Math.abs(targetVolume - lastVolumeRef.current) > 0.015 ||
      (targetVolume === 0 && lastVolumeRef.current !== 0)
    ) {
      lastVolumeRef.current = targetVolume;
      safeSetVolume(currentPlayer, targetVolume);
    }
  }, [
    cuesSilencedByMix,
    exhalePlayer,
    hapticsEnabled,
    hasAmbient,
    holdPlayer,
    inhalePlayer,
    isTransitionLeadInOnly,
    mixMode,
    snapshot,
    soundEnabled,
    stopAllPlayers,
  ]);
}

function playOneShotFromStart(
  player: AudioPlayerLike,
  isCancelled: () => boolean,
): void {
  const currentTime =
    typeof player.currentTime === "number" ? player.currentTime : 0;
  const start = () => {
    if (isCancelled()) return;
    try {
      safeSetLoop(player, false);
      safeSetVolume(player, 1);
      player.play();
    } catch {
      // Ignore playback errors in silent/unsupported environments.
    }
  };

  if (currentTime > 0.05) {
    void safeSeekTo(player, 0).then(start);
  } else {
    start();
  }
}

export function useSessionLifecycleSounds(
  snapshot: SessionSnapshot | null,
  countdownSeconds: number | null,
): void {
  const soundEnabled = usePreferencesStore((s) => s.preferences.soundEnabled);
  const countdownPlayer = useAudioPlayer(COUNTDOWN_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });
  const endPlayer = useAudioPlayer(END_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });
  const successPlayer = useAudioPlayer(SUCCESS_SOUND, {
    updateInterval: AUDIO_UPDATE_INTERVAL_MS,
  });

  const countdownPlayingRef = useRef(false);
  const countdownGenerationRef = useRef(0);
  const wasActiveSessionRef = useRef(false);
  const endedSessionIdRef = useRef<string | null>(null);
  const endGenerationRef = useRef(0);

  useEffect(() => {
    return () => {
      countdownGenerationRef.current += 1;
      endGenerationRef.current += 1;
      safePause(countdownPlayer);
      safePause(endPlayer);
      safePause(successPlayer);
    };
  }, [countdownPlayer, endPlayer, successPlayer]);

  const isCountdownActive =
    countdownSeconds !== null &&
    countdownSeconds > 0 &&
    (!snapshot || snapshot.status === "idle");

  useEffect(() => {
    if (!isCountdownActive || !soundEnabled) {
      if (countdownPlayingRef.current || countdownPlayer.playing) {
        countdownGenerationRef.current += 1;
        safePause(countdownPlayer);
        void safeSeekTo(countdownPlayer, 0);
      }
      countdownPlayingRef.current = false;
      return;
    }

    if (!countdownPlayingRef.current) {
      countdownPlayingRef.current = true;
      const generation = ++countdownGenerationRef.current;
      playOneShotFromStart(
        countdownPlayer,
        () => countdownGenerationRef.current !== generation,
      );
    }
  }, [countdownPlayer, isCountdownActive, soundEnabled]);

  useEffect(() => {
    if (!snapshot || snapshot.status === "idle") {
      wasActiveSessionRef.current = false;
      endedSessionIdRef.current = null;
      if (endPlayer.playing) {
        endGenerationRef.current += 1;
        safePause(endPlayer);
        void safeSeekTo(endPlayer, 0);
      }
      if (successPlayer.playing) {
        endGenerationRef.current += 1;
        safePause(successPlayer);
        void safeSeekTo(successPlayer, 0);
      }
      return;
    }

    if (snapshot.status === "running" || snapshot.status === "paused") {
      wasActiveSessionRef.current = true;
      return;
    }

    if (
      (snapshot.status === "completed" || snapshot.status === "ended-early") &&
      wasActiveSessionRef.current &&
      endedSessionIdRef.current !== snapshot.sessionId
    ) {
      wasActiveSessionRef.current = false;
      endedSessionIdRef.current = snapshot.sessionId;
      const isCompleted = snapshot.status === "completed";
      if (isCompleted || soundEnabled) {
        const generation = ++endGenerationRef.current;
        const player = isCompleted ? successPlayer : endPlayer;
        playOneShotFromStart(
          player,
          () => endGenerationRef.current !== generation,
        );
      }
      return;
    }

    if (!soundEnabled && endPlayer.playing) {
      endGenerationRef.current += 1;
      safePause(endPlayer);
    }
  }, [endPlayer, snapshot, soundEnabled, successPlayer]);
}
