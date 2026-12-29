/**
 * Placeholder models. Charts, levels, exercises and progression rules come from
 * the design document and will be added here.
 */
export interface WorkoutSession {
  id: string;
  /** ISO timestamp */
  date: string;
  notes?: string;
}

export interface AppSettings {
  id: 'default';
  /** ISO timestamp */
  updatedAt: string;
}
