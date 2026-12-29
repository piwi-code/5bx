import { describe, expect, it } from 'vitest';
import { CHARTS } from '../catalog/program';
import { buildPhases, isFinished, pause, resume, skip, startTimer, tick } from '../engine/timer';

const start = (cardio = true) => startTimer(buildPhases(CHARTS[0], cardio, 5), 0);

describe('timer', () => {
  it('runs 11 minutes of work plus five 5s prep gaps', () => {
    expect(isFinished(tick(start(), 684_999))).toBe(false);
    const done = tick(start(), 685_000);
    expect(isFinished(done)).toBe(true);
    expect(done.workedMs).toEqual({ '1': 120e3, '2': 60e3, '3': 60e3, '4': 60e3, '5': 360e3 });
  });

  it('catches up across several phases after the tab sleeps', () => {
    const s = tick(start(), 5000 + 120_000 + 5000 + 10_000);
    expect(s.phases[s.index]).toMatchObject({ kind: 'work', slot: '2' });
    expect(s.remainingMs).toBe(50_000);
  });

  it('holds its time while paused', () => {
    const paused = pause(start(), 2000);
    expect(tick(paused, 999_999).remainingMs).toBe(3000);
    expect(resume(paused, 100_000).endsAt).toBe(103_000);
  });

  it('skips to the next phase, recording time worked and staying paused', () => {
    const working = tick(start(), 35_000);
    const next = skip(working, 35_000);
    expect(next.phases[next.index]).toMatchObject({ kind: 'prep', slot: '2' });
    expect(next.workedMs['1']).toBe(30_000);
    expect(skip(pause(working, 35_000), 40_000).endsAt).toBeNull();
  });

  it('does not skip twice when a phase expires as skip is pressed', () => {
    expect(skip(start(), 5000).index).toBe(1);
  });

  it('uses the chosen gap between slots, with a shorter lead-in', () => {
    const gaps = buildPhases(CHARTS[0], true, 30).filter((p) => p.kind === 'prep');
    expect(gaps.map((p) => p.durationMs)).toEqual([10e3, 30e3, 30e3, 30e3, 30e3]);
  });

  it('can leave cardio out', () => {
    expect(isFinished(tick(start(false), 320_000))).toBe(true);
  });
});
