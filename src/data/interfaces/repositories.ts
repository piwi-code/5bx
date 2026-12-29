import { AppSettings, WorkoutSession } from '../../domain/models/types';

export interface AppDataSnapshot {
  /** Stops another app's backup (e.g. Beast Mode's) being imported here. */
  app: '5bx';
  version: 1;
  exportedAt: string;
  settings: AppSettings | null;
  sessions: WorkoutSession[];
}

export interface IWorkoutRepository {
  getSettings(): Promise<AppSettings | null>;
  saveSettings(settings: AppSettings): Promise<void>;
  /** Newest first. */
  getSessions(): Promise<WorkoutSession[]>;
  saveSession(session: WorkoutSession): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  exportSnapshot(): Promise<AppDataSnapshot>;
  /** Replaces everything currently stored. */
  importSnapshot(snapshot: AppDataSnapshot): Promise<void>;
}
