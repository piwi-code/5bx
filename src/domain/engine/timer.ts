import { Chart, SlotId, STRENGTH_SLOTS } from '../models/types';

/** Longest lead-in before the first exercise, when there is nothing to recover from. */
export const MAX_LEAD_IN_SEC = 10;

export interface Phase {
  kind: 'prep' | 'work';
  slot: SlotId;
  durationMs: number;
  /** Runs past its limit until ended by hand, with remainingMs going negative. Set on work. */
  open?: boolean;
}

/** Plain data so it can be saved and restored. Times are epoch milliseconds. */
export interface TimerState {
  phases: Phase[];
  /** Equal to phases.length once finished. */
  index: number;
  /** When the current phase ends; null while paused or finished. */
  endsAt: number | null;
  remainingMs: number;
  /** Time actually spent on each completed or skipped slot. */
  workedMs: Partial<Record<SlotId, number>>;
}

/** Pass null to leave cardio out. Without an amount to reach, cardio ends when time is up. */
export function buildPhases(
  chart: Chart,
  cardio: { amount: number | null; limitSec: number } | null,
  gapSec: number
): Phase[] {
  const slots: SlotId[] = cardio ? [...STRENGTH_SLOTS, '5'] : STRENGTH_SLOTS;
  return slots.flatMap((slot, i): Phase[] => [
    {
      kind: 'prep',
      slot,
      durationMs: 1000 * (i === 0 ? Math.min(gapSec, MAX_LEAD_IN_SEC) : gapSec),
    },
    {
      kind: 'work',
      slot,
      durationMs: 1000 * (slot === '5' ? (cardio?.limitSec ?? 0) : chart.slots[slot].durationSec),
      open: slot !== '5' || cardio?.amount !== null,
    },
  ]);
}

export function startTimer(phases: Phase[], now: number): TimerState {
  const remainingMs = phases[0].durationMs;
  return { phases, index: 0, endsAt: now + remainingMs, remainingMs, workedMs: {} };
}

export const isFinished = (s: TimerState) => s.index >= s.phases.length;

function nextPhase(s: TimerState, startAt: number, running: boolean): TimerState {
  const phase = s.phases[s.index];
  const index = s.index + 1;
  const remainingMs = s.phases[index]?.durationMs ?? 0;
  return {
    ...s,
    index,
    remainingMs,
    endsAt: running && index < s.phases.length ? startAt + remainingMs : null,
    workedMs:
      phase.kind === 'work'
        ? { ...s.workedMs, [phase.slot]: phase.durationMs - s.remainingMs }
        : s.workedMs,
  };
}

/** Works from the clock, so a throttled or sleeping tab catches up correctly. */
export function tick(s: TimerState, now: number): TimerState {
  let state = s;
  while (state.endsAt !== null && now >= state.endsAt && !state.phases[state.index].open) {
    state = nextPhase({ ...state, remainingMs: 0 }, state.endsAt, true);
  }
  return state.endsAt === null ? state : { ...state, remainingMs: state.endsAt - now };
}

export function pause(s: TimerState, now: number): TimerState {
  return { ...tick(s, now), endsAt: null };
}

export function resume(s: TimerState, now: number): TimerState {
  return isFinished(s) || s.endsAt !== null ? s : { ...s, endsAt: now + s.remainingMs };
}

/** Ends the current phase: starts a slot early, or moves on to the next one. */
export function skip(s: TimerState, now: number): TimerState {
  const current = tick(s, now);
  // The phase can expire just as the button is pressed; don't skip two.
  if (current.index !== s.index || isFinished(current)) return current;
  return nextPhase(current, now, current.endsAt !== null);
}
