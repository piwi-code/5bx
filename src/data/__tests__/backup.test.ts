import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../domain/catalog/program';
import { WorkoutSession } from '../../domain/models/types';
import { DexieWorkoutRepository } from '../local/dexieRepository';
import { parseSnapshot } from '../snapshot';

const session = (id: string, date: string): WorkoutSession => ({
  id,
  date,
  loggedAt: `${date}T08:00:00.000Z`,
  chartId: 1,
  level: 2,
  reps: { '1': 8, '2': 8, '3': 10, '4': null },
  times: { '1': 95, '2': 60, '3': 72, '4': null },
  cardio: { mode: 'row', seconds: 350, metres: 1025 },
});
const oldCardio: WorkoutSession = {
  ...session('old', '2026-01-01'),
  cardio: { mode: 'run', minutes: 20, km: 3.5 },
};
const file = (over: object) =>
  JSON.stringify({ app: '5bx', version: 1, settings: null, sessions: [], ...over });

describe('backup', () => {
  it('restores exactly what was exported, replacing later changes', async () => {
    const repo = new DexieWorkoutRepository();
    await repo.saveSettings({ ...DEFAULT_SETTINGS, sound: false });
    await repo.saveSession(session('a', '2026-01-01'));
    await repo.saveSession(session('b', '2026-01-02'));
    const backup = JSON.stringify(await repo.exportSnapshot());

    await repo.deleteSession('a');
    await repo.saveSession(session('c', '2026-01-03'));
    expect(() => parseSnapshot(file({ sessions: [oldCardio] }))).not.toThrow();
    await repo.importSnapshot(parseSnapshot(backup));

    expect(await repo.getSessions()).toEqual([
      session('b', '2026-01-02'),
      session('a', '2026-01-01'),
    ]);
    expect(await repo.getSettings()).toEqual({ ...DEFAULT_SETTINGS, sound: false });
  });

  it.each([
    ['not json', 'not valid JSON'],
    ['null', 'not a 5BX backup'],
    ['{"version":1,"plan":{},"sessions":[]}', 'not a 5BX backup'],
    [file({ version: 2 }), 'different version'],
    [file({ sessions: [{ id: 'a' }] }), 'damaged'],
    [file({ sessions: [{ ...session('a', '2026-01-01'), level: 9 }] }), 'damaged'],
    [file({ settings: { id: 'default' } }), 'damaged'],
  ])('rejects %s', (json, message) => {
    expect(() => parseSnapshot(json)).toThrow(message);
  });
});
