import {
  CardioLog,
  CardioMode,
  Position,
  Reps,
  STRENGTH_SLOTS,
  Times,
} from '../domain/models/types';
import { CARDIO_AMOUNTS, CARDIO_LABELS, cardioTarget } from '../domain/catalog/program';

export const positionLabel = (p: Position) => `Chart ${p.chartId}, Level ${p.level}`;

export const repsLabel = (reps: Reps) =>
  STRENGTH_SLOTS.map((slot) => reps[slot] ?? '–').join(' / ');

/** Time taken, including from sessions that recorded minutes. */
export const cardioSeconds = (c: CardioLog): number | undefined =>
  c.seconds ?? (c.minutes === undefined ? undefined : Math.round(c.minutes * 60));

const amountLabel = (mode: CardioMode, amount: number) =>
  `${amount.toLocaleString()} ${CARDIO_AMOUNTS[mode].unit}`;

export function cardioLabel(c: CardioLog): string {
  const amount = c[CARDIO_AMOUNTS[c.mode].key];
  const seconds = cardioSeconds(c);
  const parts = [
    amount !== undefined && amountLabel(c.mode, amount),
    seconds !== undefined && minSec(seconds),
  ].filter(Boolean);
  return `${CARDIO_LABELS[c.mode]}: ${parts.join(' in ')}`;
}

/** Rowing machines show pace per 500 m, so the target gives it too. */
export function cardioTargetLabel(position: Position, mode: CardioMode): string {
  const { amount, limitSec } = cardioTarget(position, mode);
  if (amount === null) return `${minSec(limitSec)} of intervals`;
  const pace =
    mode === 'row' ? ` (${minSec(Math.round((limitSec * 500) / amount))} per 500 m)` : '';
  return `${amountLabel(mode, amount)} in ${minSec(limitSec)}${pace}`;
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
