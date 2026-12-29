import {
  AppSettings,
  CardioMode,
  Position,
  Reps,
  STRENGTH_SLOTS,
  Times,
  WorkoutSession,
} from '../../domain/models/types';
import { findChart, isValidPosition } from '../../domain/catalog/program';
import { localDay } from '../../domain/engine/dates';
import { buildPhases, startTimer, TimerState } from '../../domain/engine/timer';

/** A guided session in progress. Kept in localStorage so a reload doesn't lose it. */
export interface WorkoutDraft {
  /** Becomes the session's id, so saving twice can't create a duplicate. */
  id: string;
  date: string;
  position: Position;
  cardioMode: CardioMode | null;
  reps: Reps;
  timer: TimerState;
}

const KEY = '5bx-draft';
export const EMPTY_REPS: Reps = { '1': null, '2': null, '3': null, '4': null };

export const EMPTY_TIMES: Times = { '1': null, '2': null, '3': null, '4': null };

export function newDraft({ position, cardioMode, gapSec }: AppSettings): WorkoutDraft {
  const phases = buildPhases(findChart(position.chartId), cardioMode !== null, gapSec);
  return {
    id: crypto.randomUUID(),
    date: localDay(),
    position,
    cardioMode,
    reps: EMPTY_REPS,
    timer: startTimer(phases, Date.now()),
  };
}

/** Applies a timer change, assuming the target was hit in any exercise it completes. */
export function advance(draft: WorkoutDraft, timer: TimerState): WorkoutDraft {
  const reps = { ...draft.reps };
  const chart = findChart(draft.position.chartId);
  for (const { kind, slot } of timer.phases.slice(draft.timer.index, timer.index)) {
    if (kind === 'work' && slot !== '5') {
      reps[slot] ??= chart.slots[slot].targets[draft.position.level - 1];
    }
  }
  return { ...draft, reps, timer };
}

export function saveDraft(draft: WorkoutDraft | null): void {
  try {
    if (draft) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: the session still works, it just won't survive a reload.
  }
}

/** Comes back paused where it was last saved. */
export function loadDraft(): WorkoutDraft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? 'null') as WorkoutDraft | null;
    if (!draft || !isValidPosition(draft.position) || !draft.timer?.phases || !draft.id)
      return null;
    return { ...draft, timer: { ...draft.timer, endsAt: null } };
  } catch {
    return null;
  }
}

export function emptySession(position: Position): WorkoutSession {
  return {
    id: crypto.randomUUID(),
    date: localDay(),
    loggedAt: new Date().toISOString(),
    chartId: position.chartId,
    level: position.level,
    reps: EMPTY_REPS,
    times: EMPTY_TIMES,
    cardio: null,
  };
}

export function draftToSession(draft: WorkoutDraft): WorkoutSession {
  // One decimal place; a cardio slot skipped within seconds counts as not done.
  const minutes = Math.round((draft.timer.workedMs['5'] ?? 0) / 6000) / 10;
  const times = { ...EMPTY_TIMES };
  for (const slot of STRENGTH_SLOTS) {
    const worked = draft.timer.workedMs[slot];
    if (draft.reps[slot] !== null && worked !== undefined) times[slot] = Math.round(worked / 1000);
  }
  return {
    ...emptySession(draft.position),
    id: draft.id,
    date: draft.date,
    reps: draft.reps,
    times,
    cardio: draft.cardioMode && minutes >= 0.5 ? { mode: draft.cardioMode, minutes } : null,
  };
}
