import React, { useEffect, useState } from 'react';
import { Check, Pencil, Play } from 'lucide-react';
import {
  AppSettings,
  CARDIO_MODES,
  CardioMode,
  Position,
  STRENGTH_SLOTS,
  WorkoutSession,
} from '../../domain/models/types';
import { CARDIO_LABELS, CHARTS, findChart } from '../../domain/catalog/program';
import { localDay } from '../../domain/engine/dates';
import {
  IN_TIME_TO_UNLOCK,
  nextPosition,
  SESSIONS_TO_UNLOCK,
  STREAK_TO_UNLOCK,
  unlockProgress,
} from '../../domain/engine/progression';
import { ChartTable } from '../components/ChartTable';
import { cardioTargetLabel, positionLabel } from '../format';

export const TodayView: React.FC<{
  settings: AppSettings;
  sessions: WorkoutSession[];
  onStart: () => void;
  onQuickLog: () => void;
  onSelectLevel: (target: Position) => void;
  onCardioMode: (mode: CardioMode | null) => void;
}> = ({ settings, sessions, onStart, onQuickLog, onSelectLevel, onCardioMode }) => {
  const { position, cardioMode } = settings;
  const [viewedId, setViewedId] = useState(position.chartId);
  useEffect(() => setViewedId(position.chartId), [position.chartId]);

  const chart = findChart(viewedId);
  // Other charts are previewed from their first level.
  const viewedLevel = viewedId === position.chartId ? position.level : 1;
  const progress = unlockProgress(sessions, settings);
  const next = nextPosition(position);
  const doneToday = sessions.some((s) => s.date === localDay());

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black">Chart {chart.chartId}</h2>
            <p className="text-sm text-navy-200">{chart.name}</p>
          </div>
          <div role="group" aria-label="View chart" className="flex gap-1.5">
            {CHARTS.map(({ chartId }) => (
              <button
                key={chartId}
                aria-label={`View chart ${chartId}`}
                aria-pressed={chartId === viewedId}
                onClick={() => setViewedId(chartId)}
                className={`${chartId === viewedId ? 'btn-primary' : 'btn-secondary'} w-11 !px-0`}
              >
                {chartId}
              </button>
            ))}
          </div>
        </div>
        <ChartTable
          chart={chart}
          position={position}
          cardioMode={cardioMode}
          onSelect={onSelectLevel}
        />
        <p className="mt-2 text-xs text-navy-200">
          {viewedId === position.chartId
            ? 'Tap any row to move to that level.'
            : `You are on ${positionLabel(position)}. Tap any row to move there.`}
        </p>
      </section>

      <section>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-primary !min-h-[52px]" onClick={onStart}>
            <Play className="h-5 w-5" aria-hidden /> Start session
          </button>
          <button className="btn-secondary !min-h-[52px]" onClick={onQuickLog}>
            <Pencil className="h-4 w-4" aria-hidden /> Quick log
          </button>
        </div>
        {doneToday && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-gold-400">
            <Check className="h-4 w-4" aria-hidden /> Session logged today
          </p>
        )}
        {next && (
          <p className="mt-2 text-sm text-navy-200">
            {positionLabel(position)}: {Math.min(progress.inTime, IN_TIME_TO_UNLOCK)}/
            {IN_TIME_TO_UNLOCK} in time in a row, or {Math.min(progress.streak, STREAK_TO_UNLOCK)}/
            {STREAK_TO_UNLOCK} days in a row, or {Math.min(progress.count, SESSIONS_TO_UNLOCK)}/
            {SESSIONS_TO_UNLOCK} sessions
          </p>
        )}
      </section>

      <section>
        <h2 className="border-b-2 border-gold-500 pb-2 font-bold">Exercises</h2>
        {STRENGTH_SLOTS.map((slot) => {
          const { name, durationSec, description } = chart.slots[slot];
          return (
            <details key={`${viewedId}-${slot}`} className="border-b border-navy-800">
              <summary className="flex min-h-[44px] cursor-pointer items-center gap-3 py-2 text-sm">
                <span className="w-4 text-lg font-black text-gold-500">{slot}</span>
                <span className="flex-1 font-semibold">{name}</span>
                <span className="shrink-0 text-navy-200">{durationSec / 60} min</span>
              </summary>
              <p className="pb-3 pl-7 text-sm leading-relaxed text-navy-200">{description}</p>
            </details>
          );
        })}
        <fieldset>
          <legend className="flex w-full items-center gap-3 py-3 text-sm">
            <span className="w-4 text-lg font-black text-gold-500">5</span>
            <span className="flex-1 font-semibold">Cardio, pick one (optional)</span>
          </legend>
          {[...CARDIO_MODES, null].map((mode) => (
            <label
              key={mode ?? 'none'}
              className="ml-7 flex min-h-[44px] cursor-pointer gap-3 border-t border-navy-800 py-3 text-sm"
            >
              <input
                type="radio"
                name="cardio"
                className="mt-0.5 h-5 w-5 shrink-0 accent-gold-500"
                checked={cardioMode === mode}
                onChange={() => onCardioMode(mode)}
              />
              <span>
                <span className="block font-semibold">
                  {mode ? CARDIO_LABELS[mode] : 'No cardio'}
                </span>
                {mode && (
                  <span className="block font-semibold text-gold-400">
                    Level {viewedLevel}:{' '}
                    {cardioTargetLabel({ chartId: viewedId, level: viewedLevel }, mode)}
                  </span>
                )}
                {mode && (
                  <span className="leading-relaxed text-navy-200">
                    {chart.slots['5'].modes[mode].description}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
};
