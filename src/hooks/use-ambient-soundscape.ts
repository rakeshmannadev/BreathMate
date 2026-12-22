import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SessionSnapshot } from '@/domain/breathing/sessionEngine';
import {
  computeAmbientTargetVolume,
  stepVolumeToward,
} from '@/hooks/audioMix';
import type { AmbientSoundscapeId, AudioMixMode } from '@/storage/models';

const RAIN_SOUND = require('../../assets/sounds/rain-sound.mp3');
const OCEAN_SOUND = require('../../assets/sounds/deep-ocean.mp3');
const FOREST_SOUND = require('../../assets/sounds/mountain-forest.mp3');
const DRONE_SOUND = require('../../assets/sounds/wram_drone.mp3');

export const AMBIENT_SOUNDSCAPES: readonly {
  id: AmbientSoundscapeId;
  label: string;
}[] = [
  { id: 'none', label: 'None' },
  { id: 'rain', label: 'Rain' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'forest', label: 'Forest' },
  { id: 'drone', label: 'Warm Drone' },
];

const RAMP_INTERVAL_MS = 60;
const FADE_IN_STEP = 0.03; // ~0.8s to reach 0.38
const FADE_OUT_STEP = 0.055; // ~0.45s smooth fade-out on pause/end/switch
const PREVIEW_DURATION_MS = 10_000;
const PREVIEW_VOLUME = 0.38;

export function getNextAmbientSoundscape(
  current: AmbientSoundscapeId
): AmbientSoundscapeId {
  const index = AMBIENT_SOUNDSCAPES.findIndex((item) => item.id === current);
  const nextIndex = (index + 1) % AMBIENT_SOUNDSCAPES.length;
  return AMBIENT_SOUNDSCAPES[nextIndex]?.id ?? 'none';
}

export function getAmbientSoundscapeLabel(id: AmbientSoundscapeId): string {
  return AMBIENT_SOUNDSCAPES.find((item) => item.id === id)?.label ?? 'None';
}

export function useAmbientSoundscape(
  soundscapeId: AmbientSoundscapeId,
  snapshot: SessionSnapshot | null,
  mixMode: AudioMixMode = 'balanced',
  soundEnabled = false
): void {
  const rainPlayer = useAudioPlayer(RAIN_SOUND);
  const oceanPlayer = useAudioPlayer(OCEAN_SOUND);
  const forestPlayer = useAudioPlayer(FOREST_SOUND);
  const dronePlayer = useAudioPlayer(DRONE_SOUND);

  const stateRef = useRef({
    snapshot,
    soundscapeId,
    mixMode,
    soundEnabled,
  });

  useEffect(() => {
    stateRef.current = { snapshot, soundscapeId, mixMode, soundEnabled };
  }, [mixMode, snapshot, soundEnabled, soundscapeId]);

  const volumesRef = useRef<Record<Exclude<AmbientSoundscapeId, 'none'>, number>>({
    rain: 0,
    ocean: 0,
    forest: 0,
    drone: 0,
  });

  useEffect(() => {
    const players: Record<
      Exclude<AmbientSoundscapeId, 'none'>,
      typeof rainPlayer
    > = {
      rain: rainPlayer,
      ocean: oceanPlayer,
      forest: forestPlayer,
      drone: dronePlayer,
    };

    const tick = () => {
      const current = stateRef.current;

      for (const id of Object.keys(players) as Exclude<
        AmbientSoundscapeId,
        'none'
      >[]) {
        const player = players[id];
        const isSelected =
          current.soundscapeId === id && current.mixMode !== 'cues-only';
        const target = isSelected
          ? computeAmbientTargetVolume({
              snapshot: current.snapshot,
              soundscapeId: current.soundscapeId,
              mixMode: current.mixMode,
              soundEnabled: current.soundEnabled,
            })
          : 0;

        const prevVol = volumesRef.current[id];
        const step = target >= prevVol ? FADE_IN_STEP : FADE_OUT_STEP;
        const nextVol = stepVolumeToward(prevVol, target, step);
        volumesRef.current[id] = nextVol;

        try {
          if (nextVol > 0.005) {
            if ('loop' in player) player.loop = true;
            if ('volume' in player) player.volume = nextVol;
            if (!player.playing) {
              player.play();
            }
          } else {
            if ('volume' in player) player.volume = 0;
            if (player.playing) {
              player.pause();
            }
          }
        } catch {
          // Ignore playback errors in unsupported or headless environments.
        }
      }
    };

    const intervalId = setInterval(tick, RAMP_INTERVAL_MS);
    tick();

    return () => {
      clearInterval(intervalId);
    };
  }, [dronePlayer, forestPlayer, oceanPlayer, rainPlayer]);

  useEffect(() => {
    return () => {
      for (const player of [rainPlayer, oceanPlayer, forestPlayer, dronePlayer]) {
        try {
          if ('volume' in player) player.volume = 0;
          player.pause();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, [dronePlayer, forestPlayer, oceanPlayer, rainPlayer]);
}

const PREVIEW_TICK_MS = 100;

export function useAmbientPreview(): {
  previewSoundscape: (id: AmbientSoundscapeId) => void;
  togglePlayPause: (id: AmbientSoundscapeId) => void;
  pausePreview: () => void;
  stopPreview: () => void;
  isPlaying: boolean;
  progress: number;
  elapsedSeconds: number;
  durationSeconds: number;
} {
  const rainPlayer = useAudioPlayer(RAIN_SOUND);
  const oceanPlayer = useAudioPlayer(OCEAN_SOUND);
  const forestPlayer = useAudioPlayer(FOREST_SOUND);
  const dronePlayer = useAudioPlayer(DRONE_SOUND);

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const activeIdRef = useRef<AmbientSoundscapeId>('none');
  const elapsedMsRef = useRef(0);
  const lastTickMsRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getPlayer = useCallback(
    (id: AmbientSoundscapeId) => {
      if (id === 'rain') return rainPlayer;
      if (id === 'ocean') return oceanPlayer;
      if (id === 'forest') return forestPlayer;
      if (id === 'drone') return dronePlayer;
      return null;
    },
    [dronePlayer, forestPlayer, oceanPlayer, rainPlayer]
  );

  const pauseAllPlayers = useCallback(
    (resetPosition: boolean) => {
      for (const player of [rainPlayer, oceanPlayer, forestPlayer, dronePlayer]) {
        try {
          if ('volume' in player) player.volume = 0;
          if (player.playing) {
            player.pause();
          }
          if (resetPosition) {
            void player.seekTo?.(0)?.catch?.(() => {});
          }
        } catch {
          // Ignore cleanup errors on unsupported platforms.
        }
      }
    },
    [dronePlayer, forestPlayer, oceanPlayer, rainPlayer]
  );

  const clearPreviewTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    lastTickMsRef.current = null;
  }, []);

  const stopPreview = useCallback(() => {
    clearPreviewTimer();
    pauseAllPlayers(true);
    elapsedMsRef.current = 0;
    setElapsedMs(0);
    setIsPlaying(false);
  }, [clearPreviewTimer, pauseAllPlayers]);

  const pausePreview = useCallback(() => {
    clearPreviewTimer();
    pauseAllPlayers(false);
    setIsPlaying(false);
  }, [clearPreviewTimer, pauseAllPlayers]);

  const startLoop = useCallback(
    (id: AmbientSoundscapeId) => {
      const target = getPlayer(id);
      if (!target) return;

      clearPreviewTimer();
      try {
        if ('loop' in target) target.loop = true;
        if ('volume' in target) target.volume = PREVIEW_VOLUME;
        target.play();
      } catch {
        // Ignore playback errors in unsupported or headless environments.
      }

      setIsPlaying(true);
      lastTickMsRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const delta =
          lastTickMsRef.current !== null ? Math.max(0, now - lastTickMsRef.current) : 0;
        lastTickMsRef.current = now;
        const nextElapsed = Math.min(PREVIEW_DURATION_MS, elapsedMsRef.current + delta);
        elapsedMsRef.current = nextElapsed;
        setElapsedMs(nextElapsed);

        if (nextElapsed >= PREVIEW_DURATION_MS) {
          clearPreviewTimer();
          pauseAllPlayers(true);
          elapsedMsRef.current = 0;
          setElapsedMs(0);
          setIsPlaying(false);
        }
      }, PREVIEW_TICK_MS);
    },
    [clearPreviewTimer, getPlayer, pauseAllPlayers]
  );

  const previewSoundscape = useCallback(
    (id: AmbientSoundscapeId) => {
      stopPreview();
      activeIdRef.current = id;
      if (id === 'none') return;
      startLoop(id);
    },
    [startLoop, stopPreview]
  );

  const togglePlayPause = useCallback(
    (id: AmbientSoundscapeId) => {
      if (id === 'none') {
        stopPreview();
        return;
      }
      if (activeIdRef.current !== id) {
        previewSoundscape(id);
        return;
      }
      if (isPlaying) {
        pausePreview();
      } else {
        startLoop(id);
      }
    },
    [isPlaying, pausePreview, previewSoundscape, startLoop, stopPreview]
  );

  useEffect(() => {
    return () => {
      clearPreviewTimer();
      pauseAllPlayers(true);
    };
  }, [clearPreviewTimer, pauseAllPlayers]);

  return {
    previewSoundscape,
    togglePlayPause,
    pausePreview,
    stopPreview,
    isPlaying,
    progress: Math.min(1, elapsedMs / PREVIEW_DURATION_MS),
    elapsedSeconds: Math.floor(elapsedMs / 1000),
    durationSeconds: PREVIEW_DURATION_MS / 1000,
  };
}
