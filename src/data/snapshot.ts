import {
  AppSettings,
  CARDIO_MODES,
  CardioLog,
  STRENGTH_SLOTS,
  WorkoutSession,
} from '../domain/models/types';
import { isValidPosition } from '../domain/catalog/program';
import { AppDataSnapshot } from './interfaces/repositories';

const isAmount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isTimestamp = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

function isCardio(c: CardioLog | null): boolean {
  if (c === null) return true;
  return (
    CARDIO_MODES.includes(c?.mode) &&
    [c.seconds, c.minutes, c.metres, c.km, c.steps, c.skips].every(
      (v) => v === undefined || isAmount(v)
    )
  );
}

function isSession(s: WorkoutSession): boolean {
  return (
    typeof s?.id === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
    isTimestamp(s.date) &&
    isTimestamp(s.loggedAt) &&
    isValidPosition(s) &&
    STRENGTH_SLOTS.every((slot) => s.reps?.[slot] === null || isAmount(s.reps?.[slot])) &&
    (s.times === undefined ||
      STRENGTH_SLOTS.every((slot) => s.times?.[slot] === null || isAmount(s.times?.[slot]))) &&
    isCardio(s.cardio) &&
    (s.notes === undefined || typeof s.notes === 'string')
  );
}

function isSettings(s: AppSettings | null | undefined): boolean {
  if (s === null) return true;
  return (
    s?.id === 'default' &&
    isValidPosition(s.position) &&
    isTimestamp(s.levelSince) &&
    Array.isArray(s.dismissed) &&
    (s.cardioMode === null || CARDIO_MODES.includes(s.cardioMode)) &&
    typeof s.sound === 'boolean' &&
    // Missing from backups made before this setting existed.
    (s.gapSec === undefined || (isAmount(s.gapSec) && s.gapSec <= 300))
  );
}

/** Parses a backup file, throwing a user-readable error if it isn't usable. */
export function parseSnapshot(json: string): AppDataSnapshot {
  let data: Partial<AppDataSnapshot> | null;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (data?.app !== '5bx') throw new Error('That file is not a 5BX backup.');
  if (data.version !== 1) {
    throw new Error('That backup was made by a different version of the app.');
  }
  if (
    !Array.isArray(data.sessions) ||
    !data.sessions.every(isSession) ||
    !isSettings(data.settings)
  ) {
    throw new Error('That backup is damaged.');
  }
  return data as AppDataSnapshot;
}
