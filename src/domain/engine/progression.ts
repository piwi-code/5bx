import {
  AppSettings,
  Chart,
  Position,
  STRENGTH_SLOTS,
  UnlockTrigger,
  WorkoutSession,
} from '../models/types';
import {
  CARDIO_AMOUNTS,
  cardioTarget,
  CHARTS,
  findChart,
  isValidPosition,
  levelCount,
} from '../catalog/program';
import { longestStreak } from './dates';

export const IN_TIME_TO_UNLOCK = 2;
export const STREAK_TO_UNLOCK = 7;
export const SESSIONS_TO_UNLOCK = 14;

export function comparePositions(a: Position, b: Position): number {
  return a.chartId - b.chartId || a.level - b.level;
}

export function nextPosition(p: Position, charts: Chart[] = CHARTS): Position | null {
  if (p.level < levelCount(findChart(p.chartId, charts))) {
    return { chartId: p.chartId, level: p.level + 1 };
  }
  const i = charts.findIndex((c) => c.chartId === p.chartId);
  return charts[i + 1] ? { chartId: charts[i + 1].chartId, level: 1 } : null;
}

/** Any strength slot done. Cardio-only sessions never count towards a level. */
export function hasStrengthWork(s: Pick<WorkoutSession, 'reps'>): boolean {
  return STRENGTH_SLOTS.some((slot) => (s.reps[slot] ?? 0) > 0);
}

/** All four exercises done to target reps, each inside its own time limit. */
export function doneInTime(s: WorkoutSession): boolean {
  const chart = findChart(s.chartId);
  return STRENGTH_SLOTS.every((slot) => {
    const { targets, durationSec } = chart.slots[slot];
    return (
      (s.reps[slot] ?? 0) >= targets[s.level - 1] && (s.times?.[slot] ?? Infinity) <= durationSec
    );
  });
}

/** Cardio target reached in time. For interest only: it never affects the level. */
export function cardioInTime(s: WorkoutSession): boolean {
  if (!s.cardio) return false;
  const { amount, limitSec } = cardioTarget(s, s.cardio.mode);
  if (amount === null) return false;
  const done = s.cardio[CARDIO_AMOUNTS[s.cardio.mode].key] ?? 0;
  return done >= amount && (s.cardio.seconds ?? Infinity) <= limitSec;
}

export interface UnlockProgress {
  /** Latest run of back-to-back sessions done in time. */
  inTime: number;
  streak: number;
  count: number;
  triggers: UnlockTrigger[];
}

export function unlockProgress(sessions: WorkoutSession[], settings: AppSettings): UnlockProgress {
  const atLevel = sessions.filter(
    (s) =>
      comparePositions(s, settings.position) === 0 &&
      s.loggedAt >= settings.levelSince &&
      hasStrengthWork(s)
  );
  const streak = longestStreak(atLevel.map((s) => s.date));
  const count = atLevel.length;
  const triggers: UnlockTrigger[] = [];
  // Once earned, a slower session afterwards doesn't take the offer away.
  let inTime = 0;
  let bestInTime = 0;
  for (const s of [...atLevel].sort(
    (a, b) => a.date.localeCompare(b.date) || a.loggedAt.localeCompare(b.loggedAt)
  )) {
    inTime = doneInTime(s) ? inTime + 1 : 0;
    bestInTime = Math.max(bestInTime, inTime);
  }
  if (bestInTime >= IN_TIME_TO_UNLOCK) triggers.push('performance');
  if (streak >= STREAK_TO_UNLOCK || count >= SESSIONS_TO_UNLOCK) triggers.push('consistency');
  return { inTime, streak, count, triggers };
}

/** Triggers to offer in the banner: met, not declined, and there is a level to go to. */
export function pendingOffers(progress: UnlockProgress, settings: AppSettings): UnlockTrigger[] {
  if (!nextPosition(settings.position)) return [];
  return progress.triggers.filter((t) => !settings.dismissed.includes(t));
}

/** Any level can be chosen at any time. */
export function moveTo(target: Position, settings: AppSettings, now = new Date()): AppSettings {
  if (!isValidPosition(target) || comparePositions(target, settings.position) === 0) {
    return settings;
  }
  return {
    ...settings,
    position: { chartId: target.chartId, level: target.level },
    levelSince: now.toISOString(),
    dismissed: [],
  };
}
