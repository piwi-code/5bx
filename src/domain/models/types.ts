export type StrengthSlot = '1' | '2' | '3' | '4';
export type SlotId = StrengthSlot | '5';
export const STRENGTH_SLOTS: StrengthSlot[] = ['1', '2', '3', '4'];

/** 'skip' means skipping with a rope. Not doing cardio is a null CardioLog. */
export type CardioMode = 'indoor' | 'row' | 'run' | 'skip';
export const CARDIO_MODES: CardioMode[] = ['indoor', 'row', 'run', 'skip'];

export interface Exercise {
  name: string;
  /** Fits a chart column heading. */
  shortName: string;
  durationSec: number;
  description: string;
  /** Target total reps, one entry per level. */
  targets: number[];
}

/** An amount to reach within a time limit, one entry per level. */
export interface CardioOption {
  description: string;
  /** In the unit given by CARDIO_AMOUNTS. Null means just keep going until time is up. */
  targets: number[] | null;
  limitsSec: number[];
}

export interface Chart {
  chartId: number;
  name: string;
  focus: string;
  slots: Record<StrengthSlot, Exercise> & {
    '5': { modes: Record<CardioMode, CardioOption> };
  };
}

export interface Position {
  chartId: number;
  /** 1-based */
  level: number;
}

export interface CardioLog {
  mode: CardioMode;
  seconds?: number;
  /** Only on sessions logged before cardio was timed in seconds. */
  minutes?: number;
  metres?: number;
  km?: number;
  /** Left-foot landings, as in the original 5BX. */
  steps?: number;
  skips?: number;
}

/** null means the slot was not done. */
export type Reps = Record<StrengthSlot, number | null>;

/** Seconds taken per exercise; null means not timed. */
export type Times = Record<StrengthSlot, number | null>;

export interface WorkoutSession extends Position {
  id: string;
  /** Local calendar day the workout was done, YYYY-MM-DD */
  date: string;
  /** ISO timestamp of when it was first saved */
  loggedAt: string;
  reps: Reps;
  /** Missing on sessions logged before exercises were timed. */
  times?: Times;
  cardio: CardioLog | null;
  notes?: string;
}

/** 'performance' is finishing in time; 'consistency' covers both the 7-day streak and the 14-session count. */
export type UnlockTrigger = 'performance' | 'consistency';

export interface AppSettings {
  id: 'default';
  position: Position;
  /** ISO timestamp of arriving at this level; earlier sessions don't count towards unlocking. */
  levelSince: string;
  /** Unlock offers answered with "Stay at Current Level". */
  dismissed: UnlockTrigger[];
  cardioMode: CardioMode | null;
  sound: boolean;
  /** Seconds between exercises. */
  gapSec: number;
}
