import { describe, expect, it } from 'vitest';
import { CHARTS, DEFAULT_SETTINGS, levelCount } from '../catalog/program';
import { currentStreak, longestStreak } from '../engine/dates';
import {
  canMoveTo,
  metTargets,
  moveTo,
  nextPosition,
  pendingOffers,
  previousPosition,
  unlockProgress,
} from '../engine/progression';
import { STRENGTH_SLOTS, WorkoutSession } from '../models/types';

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

describe('positions', () => {
  it('crosses chart boundaries and stops at both ends', () => {
    expect(nextPosition({ chartId: 1, level: 8 })).toEqual({ chartId: 2, level: 1 });
    expect(previousPosition({ chartId: 2, level: 1 })).toEqual({ chartId: 1, level: 8 });
    expect(nextPosition({ chartId: 3, level: 8 })).toBeNull();
    expect(previousPosition({ chartId: 1, level: 1 })).toBeNull();
  });
});

describe('unlocking', () => {
  it('needs all four targets in one session', () => {
    const hit = session(1, { reps: { '1': 6, '2': 6, '3': 8, '4': 6 } });
    expect(metTargets(hit)).toBe(true);
    expect(triggers([hit])).toEqual(['performance']);
    expect(triggers([session(1, { reps: { '1': 6, '2': 6, '3': 7, '4': 99 } })])).toEqual([]);
    expect(triggers([session(1, { reps: { '1': 6, '2': 6, '3': 8, '4': null } })])).toEqual([]);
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
    const hit = session(8, { reps: { '1': 9, '2': 9, '3': 9, '4': 9 } });
    expect(pendingOffers(unlockProgress([...days(7), hit], settings), settings)).toEqual([
      'performance',
    ]);
  });
});

describe('moving', () => {
  const now = new Date('2026-03-10T00:00:00Z');
  it('allows one step up or anywhere reached, and remembers the highest', () => {
    expect(canMoveTo({ chartId: 1, level: 3 }, DEFAULT_SETTINGS)).toBe(false);
    const l2 = moveTo({ chartId: 1, level: 2 }, { ...DEFAULT_SETTINGS, dismissed: ['performance'] }, now);
    const l3 = moveTo({ chartId: 1, level: 3 }, l2, now);
    const back = moveTo({ chartId: 1, level: 1 }, l3, now);
    expect(l2.dismissed).toEqual([]);
    expect(back.highest).toEqual({ chartId: 1, level: 3 });
    expect(back.levelSince).toBe(now.toISOString());
    expect(canMoveTo({ chartId: 1, level: 3 }, back)).toBe(true);
    expect(canMoveTo({ chartId: 1, level: 4 }, back)).toBe(false);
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
