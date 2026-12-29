import { CardioLog, Position, Reps, STRENGTH_SLOTS } from '../domain/models/types';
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

export function clock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
