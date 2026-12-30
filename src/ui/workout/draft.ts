import {
  AppSettings,
  CardioLog,
  CardioMode,
  Position,
  Reps,
  STRENGTH_SLOTS,
  Times,
  WorkoutSession,
} from '../../domain/models/types';
import {
  CARDIO_AMOUNTS,
  cardioTarget,
  findChart,
  isValidPosition,
} from '../../domain/catalog/program';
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
  cardioAmount: number | null;
  timer: TimerState;
}

const KEY = '5bx-draft';
const MIN_CARDIO_SEC = 30;
export const EMPTY_REPS: Reps = { '1': null, '2': null, '3': null, '4': null };

export const EMPTY_TIMES: Times = { '1': null, '2': null, '3': null, '4': null };

export function newDraft({ position, cardioMode, gapSec }: AppSettings): WorkoutDraft {
  const cardio = cardioMode && cardioTarget(position, cardioMode);
  const phases = buildPhases(findChart(position.chartId), cardio, gapSec);
  return {
    id: crypto.randomUUID(),
    date: localDay(),
    position,
    cardioMode,
    reps: EMPTY_REPS,
    cardioAmount: null,
    timer: startTimer(phases, Date.now()),
  };
}

/** Applies a timer change, assuming the target was hit in anything it completes. */
export function advance(draft: WorkoutDraft, timer: TimerState): WorkoutDraft {
  const reps = { ...draft.reps };
  let { cardioAmount } = draft;
  const chart = findChart(draft.position.chartId);
  for (const { kind, slot } of timer.phases.slice(draft.timer.index, timer.index)) {
    if (kind !== 'work') continue;
    if (slot === '5') {
      if (draft.cardioMode) cardioAmount ??= cardioTarget(draft.position, draft.cardioMode).amount;
    } else {
      reps[slot] ??= chart.slots[slot].targets[draft.position.level - 1];
    }
  }
  return { ...draft, reps, cardioAmount, timer };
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
  const { cardioMode } = draft;
  const seconds = Math.round((draft.timer.workedMs['5'] ?? 0) / 1000);
  // Skipping past cardio within seconds counts as not doing it.
  const cardio: CardioLog | null =
    cardioMode && seconds >= MIN_CARDIO_SEC
      ? {
          mode: cardioMode,
          seconds,
          [CARDIO_AMOUNTS[cardioMode].key]: draft.cardioAmount ?? undefined,
        }
      : null;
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
    cardio,
  };
}
