import React from 'react';
import { AppSettings, Position } from '../../domain/models/types';
import { CHARTS, levelCount } from '../../domain/catalog/program';
import {
  canMoveTo,
  comparePositions,
  nextPosition,
  previousPosition,
} from '../../domain/engine/progression';
import { positionLabel } from '../format';

export const LevelPicker: React.FC<{
  settings: AppSettings;
  onMove: (target: Position) => void;
}> = ({ settings, onMove }) => {
  const prev = previousPosition(settings.position);
  const next = nextPosition(settings.position);
  const confirmMove = (target: Position) => {
    if (
      window.confirm(
        `Move to ${positionLabel(target)}? Your progress towards the next level restarts.`
      )
    )
      onMove(target);
  };

  return (
    <details>
      <summary className="cursor-pointer py-2 text-sm font-semibold text-gold-400">
        Change level
      </summary>
      <div className="space-y-4 pt-2">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary" disabled={!prev} onClick={() => prev && confirmMove(prev)}>
            Step back
          </button>
          <button className="btn-secondary" disabled={!next} onClick={() => next && confirmMove(next)}>
            Step up
          </button>
        </div>
        {CHARTS.map((chart) => (
          <div key={chart.chartId}>
            <p className="mb-2 text-sm text-navy-200">
              Chart {chart.chartId}: {chart.name}
            </p>
            <div className="grid grid-cols-8 gap-1">
              {Array.from({ length: levelCount(chart) }, (_, i) => {
                const target = { chartId: chart.chartId, level: i + 1 };
                const current = comparePositions(target, settings.position) === 0;
                return (
                  <button
                    key={i}
                    aria-label={positionLabel(target)}
                    aria-current={current ? 'true' : undefined}
                    disabled={!current && !canMoveTo(target, settings)}
                    onClick={() => !current && confirmMove(target)}
                    className={`${current ? 'btn-primary' : 'btn-secondary'} !px-0`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
};
