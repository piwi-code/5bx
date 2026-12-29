import { AppSettings, CardioMode, Chart, Position } from '../models/types';
import program from './program.json';

/** To add a chart, append it to program.json. */
export const CHARTS: Chart[] = program.charts;

export const CARDIO_LABELS: Record<CardioMode, string> = {
  indoor: 'Indoor',
  run: 'Run',
  skip: 'Skipping rope',
};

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
  highest: { chartId: 1, level: 1 },
  dismissed: [],
  cardioMode: 'indoor',
  sound: true,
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
  return !!chart && !!p && Number.isInteger(p.level) && p.level >= 1 && p.level <= levelCount(chart);
}
