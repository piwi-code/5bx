import { describe, expect, it } from 'vitest';
import { CHARTS } from '../catalog/program';
import { buildPhases, isFinished, pause, resume, skip, startTimer, tick } from '../engine/timer';

const start = (cardio = true) => startTimer(buildPhases(CHARTS[0], cardio ? { amount: 1000, limitSec: 360 } : null, 5), 0);
/** 5s gap, then the first exercise begins at 5000. */
const working = (at: number) => tick(start(), at);

describe('timer', () => {
  it('runs past the limit until ended, recording the real time', () => {
    const over = working(5000 + 135_000);
    expect(over.index).toBe(1);
    expect(over.remainingMs).toBe(-15_000);
    const done = skip(over, 5000 + 135_000);
    expect(done.phases[done.index]).toMatchObject({ kind: 'prep', slot: '2' });
    expect(done.workedMs['1']).toBe(135_000);
  });

  it('records less than the limit when finished early', () => {
    expect(skip(working(35_000), 35_000).workedMs['1']).toBe(30_000);
  });

  it('starts the next exercise by itself after the gap, even if the tab slept', () => {
    const done = skip(working(35_000), 35_000);
    const later = tick(done, 35_000 + 5000 + 20_000);
    expect(later.phases[later.index]).toMatchObject({ kind: 'work', slot: '2' });
    expect(later.remainingMs).toBe(40_000);
  });

  it('leaves pauses out of the time, including when over the limit', () => {
    const paused = pause(working(135_000), 135_000);
    expect(tick(paused, 999_999).remainingMs).toBe(-10_000);
    expect(skip(resume(paused, 500_000), 502_000).workedMs['1']).toBe(132_000);
  });

  it('ends after the last exercise, with cardio also running until ended', () => {
    const run = (cardio: boolean) => {
      let s = start(cardio);
      for (let i = 0; i < 8; i++) s = skip(s, 0);
      return s;
    };
    expect(isFinished(run(false))).toBe(true);
    const cardio = run(true);
    const over = tick(cardio, 5000 + 400_000);
    expect(over.remainingMs).toBe(-40_000);
    const done = skip(over, 5000 + 400_000);
    expect(isFinished(done)).toBe(true);
    expect(done.workedMs['5']).toBe(400_000);
  });

  it('ends cardio by itself when there is no amount to reach', () => {
    let s = startTimer(buildPhases(CHARTS[0], { amount: null, limitSec: 360 }, 5), 0);
    for (let i = 0; i < 8; i++) s = skip(s, 0);
    expect(isFinished(tick(s, 5000 + 359_999))).toBe(false);
    expect(isFinished(tick(s, 5000 + 360_000))).toBe(true);
  });

  it('does not skip twice when a gap expires as skip is pressed', () => {
    expect(skip(start(), 5000).index).toBe(1);
  });

  it('uses the chosen gap between slots, with a shorter lead-in', () => {
    const gaps = buildPhases(CHARTS[0], { amount: 1000, limitSec: 360 }, 30).filter((p) => p.kind === 'prep');
    expect(gaps.map((p) => p.durationMs)).toEqual([10e3, 30e3, 30e3, 30e3, 30e3]);
  });
});
