import React from 'react';
import { AppSettings, Position, WorkoutSession } from '../../domain/models/types';
import {
  IN_TIME_TO_UNLOCK,
  nextPosition,
  pendingOffers,
  STREAK_TO_UNLOCK,
  unlockProgress,
} from '../../domain/engine/progression';
import { positionLabel } from '../format';

export const LevelUpBanner: React.FC<{
  settings: AppSettings;
  sessions: WorkoutSession[];
  onMove: (target: Position) => void;
  onStay: () => void;
}> = ({ settings, sessions, onMove, onStay }) => {
  const progress = unlockProgress(sessions, settings);
  const offers = pendingOffers(progress, settings);
  const next = nextPosition(settings.position);
  if (offers.length === 0 || !next) return null;

  return (
    <section className="mb-6 rounded-xl border border-gold-500 p-4">
      <h2 className="font-bold text-gold-400">Level Up Available</h2>
      <p className="mt-1 text-sm text-navy-200">
        {offers.includes('performance')
          ? `You finished all four exercises in time, ${IN_TIME_TO_UNLOCK} sessions in a row.`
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
  );
};
