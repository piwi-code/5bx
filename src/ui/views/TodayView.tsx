import React from 'react';
import { Check, Pencil, Play } from 'lucide-react';
import {
  AppSettings,
  CardioMode,
  Position,
  STRENGTH_SLOTS,
  WorkoutSession,
} from '../../domain/models/types';
import { findChart, levelCount } from '../../domain/catalog/program';
import { localDay } from '../../domain/engine/dates';
import {
  nextPosition,
  pendingOffers,
  SESSIONS_TO_UNLOCK,
  STREAK_TO_UNLOCK,
  unlockProgress,
} from '../../domain/engine/progression';
import { CardioPicker } from '../components/CardioPicker';
import { HowTo } from '../components/HowTo';
import { LevelPicker } from '../components/LevelPicker';
import { positionLabel } from '../format';

export const TodayView: React.FC<{
  settings: AppSettings;
  sessions: WorkoutSession[];
  onStart: () => void;
  onQuickLog: () => void;
  onMove: (target: Position) => void;
  onStay: () => void;
  onCardioMode: (mode: CardioMode | null) => void;
}> = ({ settings, sessions, onStart, onQuickLog, onMove, onStay, onCardioMode }) => {
  const { position, cardioMode } = settings;
  const chart = findChart(position.chartId);
  const progress = unlockProgress(sessions, settings);
  const offers = pendingOffers(progress, settings);
  const next = nextPosition(position);
  const doneToday = sessions.some((s) => s.date === localDay());

  return (
    <div className="space-y-4">
      {offers.length > 0 && next && (
        <section className="rounded-2xl border border-gold-500 bg-navy-900 p-4">
          <h2 className="font-bold text-gold-400">Level Up Available</h2>
          <p className="mt-1 text-sm text-navy-200">
            {offers.includes('performance')
              ? 'You hit all four targets in one session.'
              : progress.streak >= STREAK_TO_UNLOCK
                ? `You logged ${progress.streak} days in a row at this level.`
                : `You logged ${progress.count} sessions at this level.`}{' '}
            Next is {positionLabel(next)}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => onMove(next)}>
              Advance Now
            </button>
            <button className="btn-secondary" onClick={onStay}>
              Stay at Current Level
            </button>
          </div>
        </section>
      )}

      <section className="card space-y-4">
        <div>
          <p className="text-sm text-navy-200">
            Chart {chart.chartId}: {chart.name}
          </p>
          <h2 className="text-2xl font-bold">
            Level {position.level}{' '}
            <span className="text-base font-normal text-navy-200">of {levelCount(chart)}</span>
          </h2>
          {next && (
            <p className="mt-1 text-sm text-navy-200">
              Best streak {Math.min(progress.streak, STREAK_TO_UNLOCK)}/{STREAK_TO_UNLOCK} days,{' '}
              {Math.min(progress.count, SESSIONS_TO_UNLOCK)}/{SESSIONS_TO_UNLOCK} sessions at this
              level
            </p>
          )}
          {doneToday && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-gold-400">
              <Check className="h-4 w-4" aria-hidden /> Session logged today
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-primary !min-h-[52px]" onClick={onStart}>
            <Play className="h-5 w-5" aria-hidden /> Start session
          </button>
          <button className="btn-secondary !min-h-[52px]" onClick={onQuickLog}>
            <Pencil className="h-4 w-4" aria-hidden /> Quick log
          </button>
        </div>
        <LevelPicker settings={settings} onMove={onMove} />
      </section>

      <section className="card divide-y divide-navy-800 !py-1">
        {STRENGTH_SLOTS.map((slot) => {
          const exercise = chart.slots[slot];
          return (
            <div key={slot} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold">{exercise.name}</h3>
                <p className="shrink-0 font-bold text-gold-400">
                  {exercise.targets[position.level - 1]} reps
                </p>
              </div>
              <p className="text-sm text-navy-200">{exercise.durationSec / 60} min</p>
              <HowTo text={exercise.description} />
            </div>
          );
        })}
        <div className="space-y-3 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold">Cardio</h3>
            <p className="shrink-0 text-sm text-navy-200">
              {chart.slots['5'].durationSec / 60} min, optional
            </p>
          </div>
          <CardioPicker value={cardioMode} onChange={onCardioMode} />
          {cardioMode && (
            <p className="text-sm text-navy-200">{chart.slots['5'].modes[cardioMode]}</p>
          )}
        </div>
      </section>
    </div>
  );
};
