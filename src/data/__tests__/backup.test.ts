import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DexieWorkoutRepository } from '../local/dexieRepository';
import { parseSnapshot } from '../snapshot';

describe('backup', () => {
  it('restores exactly what was exported, replacing later changes', async () => {
    const repo = new DexieWorkoutRepository();
    await repo.saveSettings({ id: 'default', updatedAt: '2026-01-01T00:00:00Z' });
    await repo.saveSession({ id: 'a', date: '2026-01-01T00:00:00Z', notes: 'first' });
    await repo.saveSession({ id: 'b', date: '2026-01-02T00:00:00Z' });
    const file = JSON.stringify(await repo.exportSnapshot());

    await repo.deleteSession('a');
    await repo.saveSession({ id: 'c', date: '2026-01-03T00:00:00Z' });
    await repo.importSnapshot(parseSnapshot(file));

    expect((await repo.getSessions()).map((s) => s.id)).toEqual(['b', 'a']);
    expect((await repo.getSessions())[1].notes).toBe('first');
    expect((await repo.getSettings())?.updatedAt).toBe('2026-01-01T00:00:00Z');
  });

  it.each([
    ['not json', 'not valid JSON'],
    ['null', 'not a 5BX backup'],
    ['{"version":1,"plan":{},"sessions":[]}', 'not a 5BX backup'],
    ['{"app":"5bx","version":2}', 'different version'],
    ['{"app":"5bx","version":1,"settings":null,"sessions":[{"id":"a"}]}', 'damaged'],
  ])('rejects %s', (json, message) => {
    expect(() => parseSnapshot(json)).toThrow(message);
  });
});
