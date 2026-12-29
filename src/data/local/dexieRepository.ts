import Dexie, { Table } from 'dexie';
import { AppSettings, WorkoutSession } from '../../domain/models/types';
import { AppDataSnapshot, IWorkoutRepository } from '../interfaces/repositories';

class FiveBxDB extends Dexie {
  settings!: Table<AppSettings, string>;
  sessions!: Table<WorkoutSession, string>;

  constructor() {
    // Beast Mode shares this origin (piwi-code.github.io), so the name must stay unique.
    super('FiveBxDB');
    this.version(1).stores({ settings: 'id', sessions: 'id, date' });
  }
}

export class DexieWorkoutRepository implements IWorkoutRepository {
  private db = new FiveBxDB();

  async getSettings() {
    return (await this.db.settings.get('default')) ?? null;
  }

  async saveSettings(settings: AppSettings) {
    await this.db.settings.put(settings);
  }

  async getSessions() {
    const sessions = await this.db.sessions.toArray();
    return sessions.sort(
      (a, b) => b.date.localeCompare(a.date) || b.loggedAt.localeCompare(a.loggedAt)
    );
  }

  async saveSession(session: WorkoutSession) {
    await this.db.sessions.put(session);
  }

  async deleteSession(sessionId: string) {
    await this.db.sessions.delete(sessionId);
  }

  async exportSnapshot(): Promise<AppDataSnapshot> {
    return {
      app: '5bx',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: await this.getSettings(),
      sessions: await this.getSessions(),
    };
  }

  async importSnapshot(snapshot: AppDataSnapshot) {
    await this.db.transaction('rw', this.db.settings, this.db.sessions, async () => {
      await this.db.settings.clear();
      await this.db.sessions.clear();
      if (snapshot.settings) await this.db.settings.put(snapshot.settings);
      await this.db.sessions.bulkPut(snapshot.sessions);
    });
  }
}
