import React from 'react';
import { AppSettings, Chart, Position, STRENGTH_SLOTS } from '../../domain/models/types';
import { levelCount } from '../../domain/catalog/program';
import { canMoveTo, comparePositions } from '../../domain/engine/progression';
import { positionLabel } from '../format';

/** One chart on one page, like the 5BX booklet: climb from the bottom row to the top. */
export const ChartTable: React.FC<{
  chart: Chart;
  settings: AppSettings;
  onMove: (target: Position) => void;
}> = ({ chart, settings, onMove }) => {
  const levels = Array.from({ length: levelCount(chart) }, (_, i) => levelCount(chart) - i);

  return (
    <table className="w-full table-fixed border-collapse text-center tabular-nums">
      <caption className="sr-only">
        Chart {chart.chartId} target reps, highest level first
      </caption>
      <thead>
        <tr className="border-b-2 border-gold-500 align-bottom">
          <th scope="col" className="w-14 pb-2 text-xs font-semibold text-navy-200">
            Level
          </th>
          {STRENGTH_SLOTS.map((slot) => (
            <th key={slot} scope="col" className="px-0.5 pb-2">
              <span className="block text-lg font-black text-gold-500">{slot}</span>
              <span className="block text-xs font-semibold leading-tight text-navy-200">
                {chart.slots[slot].shortName}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {levels.map((level) => {
          const target = { chartId: chart.chartId, level };
          const order = comparePositions(target, settings.position);
          const current = order === 0;
          return (
            <tr
              key={level}
              aria-current={current ? 'true' : undefined}
              className={
                current
                  ? 'bg-gold-500 font-black text-navy-950'
                  : `border-b border-navy-800 ${order < 0 ? 'text-navy-400' : 'text-white'}`
              }
            >
              <th scope="row" className="p-0">
                <button
                  className="h-11 w-full font-bold underline decoration-dotted underline-offset-4 disabled:no-underline"
                  aria-label={current ? `${positionLabel(target)}, current` : `Move to ${positionLabel(target)}`}
                  disabled={current || !canMoveTo(target, settings)}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Move to ${positionLabel(target)}? Your progress towards the next level restarts.`
                      )
                    )
                      onMove(target);
                  }}
                >
                  {level}
                </button>
              </th>
              {STRENGTH_SLOTS.map((slot) => (
                <td key={slot}>{chart.slots[slot].targets[level - 1]}</td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
