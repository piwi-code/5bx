import { CardioLog, Position, Reps, STRENGTH_SLOTS, Times } from '../domain/models/types';
import { CARDIO_LABELS } from '../domain/catalog/program';

export const positionLabel = (p: Position) => `Chart ${p.chartId}, Level ${p.level}`;

export const repsLabel = (reps: Reps) =>
  STRENGTH_SLOTS.map((slot) => reps[slot] ?? '–').join(' / ');

export function cardioLabel(c: CardioLog): string {
  const parts = [
    c.minutes !== undefined && `${c.minutes} min`,
    c.km !== undefined && `${c.km} km`,
    c.steps !== undefined && `${c.steps} steps`,
    c.skips !== undefined && `${c.skips} skips`,
  ].filter(Boolean);
  return `${CARDIO_LABELS[c.mode]}: ${parts.join(', ')}`;
}

export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const minSec = (total: number) =>
  `${Math.floor(total / 60)}:${String(Math.round(total) % 60).padStart(2, '0')}`;

/** Counts down to 0:00, then up as +0:01 once over the limit. */
export function clock(ms: number): string {
  if (ms > -1000) return minSec(Math.max(0, Math.ceil(ms / 1000)));
  return `+${minSec(Math.floor(-ms / 1000))}`;
}

export const timesLabel = (times: Times) =>
  STRENGTH_SLOTS.map((slot) => (times[slot] === null ? '–' : minSec(times[slot]!))).join(' / ');
