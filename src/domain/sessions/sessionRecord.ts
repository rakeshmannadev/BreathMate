import type { SessionSnapshot } from '@/domain/breathing/sessionEngine';
import type { BreathingTechnique } from '@/domain/breathing/types';
import type {
  ActiveSessionCheckpoint,
  BreathingSessionRecord,
  MoodFeel,
  SessionStatus,
} from '@/storage/models';

export interface LocalDayInfo {
  timezone: string;
  localDayKey: string; // YYYY-MM-DD
}

export function getLocalDayInfo(
  timestampMs: number,
  explicitTimezone?: string
): LocalDayInfo {
  const date = new Date(timestampMs);

  let timezone = explicitTimezone;
  if (!timezone) {
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      timezone = 'UTC';
    }
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return { timezone, localDayKey: `${year}-${month}-${day}` };
    }
  } catch {
    // Fallback to local Date getters if Intl timeZone is unsupported.
  }

  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return { timezone: 'local', localDayKey: `${year}-${month}-${day}` };
}

export function buildSessionRecord(
  snapshot: SessionSnapshot,
  technique: BreathingTechnique,
  status: SessionStatus,
  dayInfo: LocalDayInfo,
  fallbackEndedAtIso: string,
  moodBefore?: MoodFeel,
  programContext?: { programId?: string; programDay?: number }
): BreathingSessionRecord {
  return {
    id: snapshot.sessionId,
    techniqueId: technique.id,
    techniqueSlug: technique.slug,
    techniqueVersion: technique.version,
    techniqueNameSnapshot: technique.name,
    status,
    plannedDurationSeconds: snapshot.targetDurationSeconds,
    actualDurationSeconds: Math.round(snapshot.elapsedSeconds),
    completedCycles: snapshot.completedCycles,
    startedAt: snapshot.startedAtIso ?? fallbackEndedAtIso,
    endedAt: snapshot.endedAtIso ?? fallbackEndedAtIso,
    timezoneAtStart: dayInfo.timezone,
    localDayKey: dayInfo.localDayKey,
    ...(moodBefore ? { moodBefore } : {}),
    ...(programContext?.programId ? { programId: programContext.programId } : {}),
    ...(programContext?.programDay ? { programDay: programContext.programDay } : {}),
  };
}

export function buildInterruptedRecordFromCheckpoint(
  checkpoint: ActiveSessionCheckpoint,
  endedAtIso: string
): BreathingSessionRecord {
  const startMs = Date.parse(checkpoint.startedAt);
  const endMs = Date.parse(endedAtIso);
  const actualDurationSeconds =
    Number.isFinite(startMs) && Number.isFinite(endMs)
      ? Math.max(0, Math.round((endMs - startMs) / 1000))
      : 0;

  return {
    id: checkpoint.sessionId,
    techniqueId: checkpoint.techniqueId,
    techniqueSlug: checkpoint.techniqueSlug,
    techniqueVersion: checkpoint.techniqueVersion,
    techniqueNameSnapshot: checkpoint.techniqueNameSnapshot,
    status: 'interrupted',
    plannedDurationSeconds: checkpoint.plannedDurationSeconds,
    actualDurationSeconds,
    completedCycles: 0,
    startedAt: checkpoint.startedAt,
    endedAt: endedAtIso,
    timezoneAtStart: checkpoint.timezoneAtStart,
    localDayKey: checkpoint.localDayKey,
    ...(checkpoint.moodBefore ? { moodBefore: checkpoint.moodBefore } : {}),
    ...(checkpoint.programId ? { programId: checkpoint.programId } : {}),
    ...(checkpoint.programDay ? { programDay: checkpoint.programDay } : {}),
  };
}
