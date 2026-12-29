import {
  AppSettings,
  Chart,
  Position,
  STRENGTH_SLOTS,
  UnlockTrigger,
  WorkoutSession,
} from '../models/types';
import { CHARTS, findChart, isValidPosition, levelCount } from '../catalog/program';
import { longestStreak } from './dates';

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

export function previousPosition(p: Position, charts: Chart[] = CHARTS): Position | null {
  if (p.level > 1) return { chartId: p.chartId, level: p.level - 1 };
  const i = charts.findIndex((c) => c.chartId === p.chartId);
  const prev = charts[i - 1];
  return prev ? { chartId: prev.chartId, level: levelCount(prev) } : null;
}

/** Any strength slot done. Cardio-only sessions never count towards a level. */
export function hasStrengthWork(s: Pick<WorkoutSession, 'reps'>): boolean {
  return STRENGTH_SLOTS.some((slot) => (s.reps[slot] ?? 0) > 0);
}

export function metTargets(s: WorkoutSession): boolean {
  const chart = findChart(s.chartId);
  return STRENGTH_SLOTS.every(
    (slot) => (s.reps[slot] ?? 0) >= chart.slots[slot].targets[s.level - 1]
  );
}

export interface UnlockProgress {
  streak: number;
  count: number;
  triggers: UnlockTrigger[];
}

export function unlockProgress(
  sessions: WorkoutSession[],
  settings: AppSettings
): UnlockProgress {
  const atLevel = sessions.filter(
    (s) =>
      comparePositions(s, settings.position) === 0 &&
      s.loggedAt >= settings.levelSince &&
      hasStrengthWork(s)
  );
  const streak = longestStreak(atLevel.map((s) => s.date));
  const count = atLevel.length;
  const triggers: UnlockTrigger[] = [];
  if (atLevel.some(metTargets)) triggers.push('performance');
  if (streak >= STREAK_TO_UNLOCK || count >= SESSIONS_TO_UNLOCK) triggers.push('consistency');
  return { streak, count, triggers };
}

/** Triggers to offer in the banner: met, not declined, and there is a level to go to. */
export function pendingOffers(progress: UnlockProgress, settings: AppSettings): UnlockTrigger[] {
  if (!nextPosition(settings.position)) return [];
  return progress.triggers.filter((t) => !settings.dismissed.includes(t));
}

/** One step up is always allowed; otherwise anywhere already reached. */
export function canMoveTo(target: Position, settings: AppSettings): boolean {
  if (!isValidPosition(target)) return false;
  const next = nextPosition(settings.position);
  return (
    comparePositions(target, settings.highest) <= 0 ||
    (!!next && comparePositions(target, next) === 0)
  );
}

export function moveTo(target: Position, settings: AppSettings, now = new Date()): AppSettings {
  if (!canMoveTo(target, settings) || comparePositions(target, settings.position) === 0) {
    return settings;
  }
  return {
    ...settings,
    position: { chartId: target.chartId, level: target.level },
    levelSince: now.toISOString(),
    highest: comparePositions(target, settings.highest) > 0 ? target : settings.highest,
    dismissed: [],
  };
}
