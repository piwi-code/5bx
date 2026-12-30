import { describe, expect, it } from 'vitest';
import { cardioTarget, CHARTS, DEFAULT_SETTINGS, levelCount } from '../catalog/program';
import { currentStreak, longestStreak } from '../engine/dates';
import {
  cardioInTime,
  doneInTime,
  moveTo,
  nextPosition,
  pendingOffers,
  unlockProgress,
} from '../engine/progression';
import { CARDIO_MODES, STRENGTH_SLOTS, WorkoutSession } from '../models/types';

const session = (day: number, over: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `s${day}`,
  date: `2026-03-${String(day).padStart(2, '0')}`,
  loggedAt: `2026-03-${String(day).padStart(2, '0')}T08:00:00.000Z`,
  chartId: 1,
  level: 1,
  reps: { '1': 1, '2': 1, '3': 1, '4': 1 },
  cardio: null,
  ...over,
});
const days = (n: number, step = 1) => Array.from({ length: n }, (_, i) => session(1 + i * step));
const triggers = (s: WorkoutSession[], settings = DEFAULT_SETTINGS) =>
  unlockProgress(s, settings).triggers;

describe('catalog', () => {
  it('has a target for every level in every slot', () => {
    for (const c of CHARTS)
      for (const s of STRENGTH_SLOTS) expect(c.slots[s].targets).toHaveLength(levelCount(c));
    expect(CHARTS.map(levelCount)).toEqual([8, 8, 8]);
  });
});

describe('cardio', () => {
  const speed = (chartId: number, level: number, mode: (typeof CARDIO_MODES)[number]) => {
    const { amount, limitSec } = cardioTarget({ chartId, level }, mode);
    return amount! / limitSec;
  };
  it('gets faster at every level, across chart boundaries too', () => {
    for (const mode of CARDIO_MODES.filter((m) => m !== 'skip')) {
      const speeds = CHARTS.flatMap((c) =>
        Array.from({ length: levelCount(c) }, (_, i) => speed(c.chartId, i + 1, mode))
      );
      expect(speeds).toHaveLength(24);
      speeds.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(speeds[i]));
    }
  });
  it('is on target only with enough distance inside the limit', () => {
    const row = (metres: number, seconds?: number) =>
      cardioInTime(session(1, { cardio: { mode: 'row', metres, seconds } }));
    expect(row(1000, 360)).toBe(true);
    expect(row(990, 300)).toBe(false);
    expect(row(1100, 361)).toBe(false);
    expect(row(1100)).toBe(false);
  });
});

describe('positions', () => {
  it('crosses chart boundaries and stops at the end', () => {
    expect(nextPosition({ chartId: 1, level: 8 })).toEqual({ chartId: 2, level: 1 });
    expect(nextPosition({ chartId: 3, level: 8 })).toBeNull();
  });
});

describe('unlocking', () => {
  const quick = (day: number, over: Partial<WorkoutSession> = {}) =>
    session(day, {
      reps: { '1': 6, '2': 6, '3': 8, '4': 6 },
      times: { '1': 120, '2': 60, '3': 45, '4': 60 },
      ...over,
    });
  const slow = (day: number) => quick(day, { times: { '1': 90, '2': 61, '3': 45, '4': 60 } });

  it('counts a session as in time only when all four exercises are', () => {
    expect(doneInTime(quick(1))).toBe(true);
    expect(doneInTime(slow(1))).toBe(false);
    expect(doneInTime(quick(1, { reps: { '1': 6, '2': 6, '3': 7, '4': 9 } }))).toBe(false);
    expect(doneInTime(quick(1, { times: { '1': 90, '2': 50, '3': 45, '4': null } }))).toBe(false);
    expect(doneInTime(quick(1, { times: undefined }))).toBe(false);
  });

  it('unlocks after two sessions in time back to back', () => {
    expect(triggers([quick(1)])).toEqual([]);
    expect(triggers([quick(1), slow(2), quick(3)])).toEqual([]);
    expect(triggers([quick(3), quick(1)])).toEqual(['performance']);
    expect(triggers([quick(1), quick(2), slow(3)])).toEqual(['performance']);
    expect(unlockProgress([quick(1), quick(2), slow(3)], DEFAULT_SETTINGS).inTime).toBe(0);
  });

  it('unlocks on 7 consecutive days, not 6 or 7 with a gap', () => {
    expect(triggers(days(6))).toEqual([]);
    expect(triggers(days(7))).toEqual(['consistency']);
    expect(triggers([...days(6), session(8)])).toEqual([]);
  });

  it('unlocks on 14 sessions without a streak', () => {
    expect(triggers(days(13, 2))).toEqual([]);
    expect(triggers(days(14, 2))).toEqual(['consistency']);
  });

  it('ignores cardio-only sessions, other levels and earlier visits to this level', () => {
    const none = { '1': null, '2': null, '3': null, '4': null };
    expect(triggers(days(7).map((s) => ({ ...s, reps: none })))).toEqual([]);
    expect(triggers(days(7).map((s) => ({ ...s, level: 2 })))).toEqual([]);
    expect(
      triggers(days(7), { ...DEFAULT_SETTINGS, levelSince: '2026-03-02T00:00:00.000Z' })
    ).toEqual([]);
  });

  it('hides a declined offer until a different trigger is met', () => {
    const settings = { ...DEFAULT_SETTINGS, dismissed: ['consistency' as const] };
    expect(pendingOffers(unlockProgress(days(7), settings), settings)).toEqual([]);
    const all = [...days(7), quick(8), quick(9)];
    expect(pendingOffers(unlockProgress(all, settings), settings)).toEqual([
      'performance',
    ]);
  });
});

describe('moving', () => {
  const now = new Date('2026-03-10T00:00:00Z');
  it('jumps to any level, restarting its counts and offers', () => {
    const before = { ...DEFAULT_SETTINGS, dismissed: ['performance' as const] };
    const jumped = moveTo({ chartId: 3, level: 5 }, before, now);
    expect(jumped.position).toEqual({ chartId: 3, level: 5 });
    expect(jumped.levelSince).toBe(now.toISOString());
    expect(jumped.dismissed).toEqual([]);
  });
  it('ignores the current level and levels that do not exist', () => {
    expect(moveTo({ chartId: 1, level: 1 }, DEFAULT_SETTINGS, now)).toBe(DEFAULT_SETTINGS);
    expect(moveTo({ chartId: 1, level: 9 }, DEFAULT_SETTINGS, now)).toBe(DEFAULT_SETTINGS);
  });
});

describe('streaks', () => {
  it('counts across month ends and ignores same-day repeats', () => {
    expect(longestStreak(['2026-02-28', '2026-03-01', '2026-03-01', '2026-03-03'])).toBe(2);
  });
  it('keeps the current streak alive until the day is over', () => {
    const d = ['2026-03-01', '2026-03-02'];
    expect(currentStreak(d, '2026-03-02')).toBe(2);
    expect(currentStreak(d, '2026-03-03')).toBe(2);
    expect(currentStreak(d, '2026-03-04')).toBe(0);
  });
});
