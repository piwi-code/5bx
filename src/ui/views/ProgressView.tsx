import React from 'react';
import { STRENGTH_SLOTS, WorkoutSession } from '../../domain/models/types';
import { currentStreak, dayNumber, localDay } from '../../domain/engine/dates';
import { cardioInTime, doneInTime, hasStrengthWork } from '../../domain/engine/progression';
import { cardioLabel, dayLabel, positionLabel, repsLabel, timesLabel } from '../format';

export const ProgressView: React.FC<{
  sessions: WorkoutSession[];
  /** Session just finished, whose blank reps should be pointed out. */
  justSavedId: string | null;
  onEdit: (session: WorkoutSession) => void;
}> = ({ sessions, justSavedId, onEdit }) => {
  const today = localDay();
  const days = sessions.map((s) => s.date);
  const logged = new Set(days.map(dayNumber));
  const last28 = Array.from({ length: 28 }, (_, i) => dayNumber(today) - 27 + i);
  const activeDays = last28.filter((d) => logged.has(d)).length;

  return (
    <div className="space-y-4">
      <section className="card space-y-4">
        <dl className="grid grid-cols-3 gap-3">
          {[
            ['Day streak', currentStreak(days, today)],
            ['Sessions', sessions.length],
            ['All in time', sessions.filter(doneInTime).length],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-navy-200">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="mb-2 text-sm text-navy-200">
            Last 4 weeks: {activeDays} active {activeDays === 1 ? 'day' : 'days'}
          </p>
          <div className="grid grid-cols-7 gap-1.5" aria-hidden>
            {last28.map((d) => (
              <span
                key={d}
                className={`flex h-8 items-center justify-center rounded-md text-xs tabular-nums ${
                  logged.has(d)
                    ? 'bg-gold-500 font-bold text-navy-950'
                    : 'bg-navy-800 text-navy-200'
                }`}
              >
                {new Date(d * 86_400_000).getUTCDate()}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="font-bold">History</h2>
        {sessions.length === 0 && (
          <p className="mt-1 text-sm text-navy-200">Sessions you log will be listed here.</p>
        )}
        <ul className="divide-y divide-navy-800">
          {sessions.map((s) => {
            const incomplete =
              s.id === justSavedId && STRENGTH_SLOTS.some((slot) => s.reps[slot] === null);
            return (
              <li key={s.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0 text-sm text-navy-200">
                  <p className="font-semibold text-white">{dayLabel(s.date)}</p>
                  <p>{positionLabel(s)}</p>
                  {(hasStrengthWork(s) || incomplete) && <p>Reps {repsLabel(s.reps)}</p>}
                  {s.times && hasStrengthWork(s) && <p>Time {timesLabel(s.times)}</p>}
                  {doneInTime(s) && <p className="font-semibold text-gold-400">All in time</p>}
                  {s.cardio && (
                    <p>
                      {cardioLabel(s.cardio)}
                      {cardioInTime(s) && <span className="text-gold-400"> (on target)</span>}
                    </p>
                  )}
                  {s.notes && <p className="mt-1 break-words italic">{s.notes}</p>}
                </div>
                <button
                  className={`${incomplete ? 'btn-primary' : 'btn-secondary'} shrink-0`}
                  aria-label={`${incomplete ? 'Add reps' : 'Edit'}: session from ${dayLabel(s.date)}`}
                  onClick={() => onEdit(s)}
                >
                  {incomplete ? 'Add reps' : 'Edit'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
