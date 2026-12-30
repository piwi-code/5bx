import React from 'react';
import { CARDIO_MODES, STRENGTH_SLOTS } from '../../domain/models/types';
import { CARDIO_LABELS, CHARTS, levelCount } from '../../domain/catalog/program';
import {
  IN_TIME_TO_UNLOCK,
  SESSIONS_TO_UNLOCK,
  STREAK_TO_UNLOCK,
} from '../../domain/engine/progression';
import { cardioTargetLabel } from '../format';

export const GuideView: React.FC = () => (
  <div className="space-y-4">
    <section className="card space-y-3 text-sm leading-relaxed text-navy-200">
      <h2 className="text-xl font-bold text-white">How it works</h2>
      <p>
        Each session is four exercises, then optional cardio. Do the target amount for each one and
        tap Done. If the time limit runs out, keep going until you finish: the clock counts how far
        over you are. Targets are totals, so count both sides together.
      </p>
      <p>
        All four exercises share one level. You can move up when you finish all four in time{' '}
        {IN_TIME_TO_UNLOCK} sessions in a row, train {STREAK_TO_UNLOCK} days in a row, or log{' '}
        {SESSIONS_TO_UNLOCK} sessions at the level. You can also change level yourself at any time.
        Cardio targets follow the same level, but missing them never holds you back.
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
              <div key={mode} className="pb-3 text-sm leading-relaxed text-navy-200">
                <h3 className="font-semibold text-white">{CARDIO_LABELS[mode]}</h3>
                <p>{chart.slots['5'].modes[mode].description}</p>
                <p className="text-gold-400">
                  Level 1: {cardioTargetLabel({ chartId: chart.chartId, level: 1 }, mode)}
                </p>
                <p className="text-gold-400">
                  Level {levelCount(chart)}:{' '}
                  {cardioTargetLabel({ chartId: chart.chartId, level: levelCount(chart) }, mode)}
                </p>
              </div>
            ))}
          </details>
        </div>
      </section>
    ))}
  </div>
);
