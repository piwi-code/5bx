import { AppSettings, CardioMode, Chart, Position } from '../models/types';
import program from './program.json';

/** To add a chart, append it to program.json. */
export const CHARTS: Chart[] = program.charts;

export const CARDIO_LABELS: Record<CardioMode, string> = {
  indoor: 'Run on the spot',
  row: 'Row',
  run: 'Run outside',
  skip: 'Skip rope',
};

/** How each kind of cardio is measured. `heading` fits a chart column. */
export const CARDIO_AMOUNTS = {
  indoor: { key: 'steps', unit: 'steps', label: 'Steps (left foot)', heading: 'Run steps' },
  row: { key: 'metres', unit: 'm', label: 'Metres', heading: 'Row metres' },
  run: { key: 'km', unit: 'km', label: 'Kilometres', heading: 'Run 1.6 km' },
  skip: { key: 'skips', unit: 'skips', label: 'Skips', heading: 'Skip rope' },
} as const;

export function cardioTarget({ chartId, level }: Position, mode: CardioMode) {
  const { targets, limitsSec } = findChart(chartId).slots['5'].modes[mode];
  return { amount: targets && targets[level - 1], limitSec: limitsSec[level - 1] };
}

export const SLOT_LABELS = {
  '1': 'Hip mobility & balance',
  '2': 'Core',
  '3': 'Glutes & posterior chain',
  '4': 'Upper body push',
  '5': 'Cardio',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  position: { chartId: 1, level: 1 },
  levelSince: '1970-01-01T00:00:00.000Z',
  dismissed: [],
  cardioMode: 'indoor',
  sound: true,
  gapSec: 30,
};

export function levelCount(chart: Chart): number {
  return chart.slots['1'].targets.length;
}

export function findChart(chartId: number, charts = CHARTS): Chart {
  const chart = charts.find((c) => c.chartId === chartId);
  if (!chart) throw new Error(`Unknown chart ${chartId}`);
  return chart;
}

export function isValidPosition(p: Position | undefined, charts = CHARTS): boolean {
  const chart = charts.find((c) => c.chartId === p?.chartId);
  return (
    !!chart && !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= levelCount(chart)
  );
}
