import React from 'react';
import { CARDIO_MODES, STRENGTH_SLOTS } from '../../domain/models/types';
import { CARDIO_LABELS, CHARTS } from '../../domain/catalog/program';
import { SESSIONS_TO_UNLOCK, STREAK_TO_UNLOCK } from '../../domain/engine/progression';

export const GuideView: React.FC = () => (
  <div className="space-y-4">
    <section className="card space-y-3 text-sm leading-relaxed text-navy-200">
      <h2 className="text-xl font-bold text-white">How it works</h2>
      <p>
        Each session is five minutes of mobility and strength, then six minutes of optional cardio.
        Rep targets are totals, so count both sides of alternating exercises together.
      </p>
      <p>
        You can move up a level when you hit all four targets in one session, train{' '}
        {STREAK_TO_UNLOCK} days in a row, or log {SESSIONS_TO_UNLOCK} sessions at the level. You can
        also change level yourself at any time. Cardio never affects your level.
      </p>
    </section>
    {CHARTS.map((chart) => (
      <section key={chart.chartId} className="card">
        <h2 className="text-lg font-bold">
          Chart {chart.chartId}: {chart.name}
        </h2>
        <p className="text-sm text-navy-200">{chart.focus}</p>
        <div className="mt-2 divide-y divide-navy-800">
          {STRENGTH_SLOTS.map((slot) => {
            const { name, description, targets } = chart.slots[slot];
            return (
              <details key={slot} className="py-1">
                <summary className="cursor-pointer py-2 text-sm font-semibold">{name}</summary>
                <p className="text-sm leading-relaxed text-navy-200">{description}</p>
                <p className="py-2 text-sm text-gold-400">Targets by level: {targets.join(', ')}</p>
              </details>
            );
          })}
          <details className="py-1">
            <summary className="cursor-pointer py-2 text-sm font-semibold">Cardio</summary>
            {CARDIO_MODES.map((mode) => (
              <p key={mode} className="pb-2 text-sm leading-relaxed text-navy-200">
                <strong className="text-white">{CARDIO_LABELS[mode]}:</strong>{' '}
                {chart.slots['5'].modes[mode]}
              </p>
            ))}
          </details>
        </div>
      </section>
    ))}
  </div>
);
