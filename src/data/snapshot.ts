import { AppDataSnapshot } from './interfaces/repositories';

/** Parses a backup file, throwing a user-readable error if it isn't usable. */
export function parseSnapshot(json: string): AppDataSnapshot {
  let data: Partial<AppDataSnapshot> | null;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (data?.app !== '5bx') throw new Error('That file is not a 5BX backup.');
  if (data.version !== 1) {
    throw new Error('That backup was made by a different version of the app.');
  }
  const validSessions =
    Array.isArray(data.sessions) &&
    data.sessions.every(
      (s) =>
        typeof s?.id === 'string' &&
        typeof s.date === 'string' &&
        !Number.isNaN(Date.parse(s.date))
    );
  const validSettings = data.settings === null || data.settings?.id === 'default';
  if (!validSessions || !validSettings) throw new Error('That backup is damaged.');
  return data as AppDataSnapshot;
}
