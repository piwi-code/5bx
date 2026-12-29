import React, { useState } from 'react';
import {
  CardioLog,
  CardioMode,
  STRENGTH_SLOTS,
  WorkoutSession,
} from '../../domain/models/types';
import { findChart } from '../../domain/catalog/program';
import { localDay } from '../../domain/engine/dates';
import { hasStrengthWork } from '../../domain/engine/progression';
import { CardioPicker } from '../components/CardioPicker';
import { RepInput } from '../components/RepInput';
import { positionLabel } from '../format';

type Metric = 'minutes' | 'km' | 'steps' | 'skips';
const METRICS: Record<CardioMode, [Metric, string][]> = {
  indoor: [['minutes', 'Minutes'], ['steps', 'Steps']],
  run: [['minutes', 'Minutes'], ['km', 'Kilometres']],
  skip: [['minutes', 'Active minutes'], ['skips', 'Skips']],
};

/** Quick Log, end-of-session review and editing a past session. */
export const LogView: React.FC<{
  title: string;
  initial: WorkoutSession;
  cancelLabel: string;
  onSave: (session: WorkoutSession) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
}> = ({ title, initial, cancelLabel, onSave, onCancel, onDelete }) => {
  const [session, setSession] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const chart = findChart(session.chartId);
  const { cardio } = session;
  const patch = (p: Partial<WorkoutSession>) => setSession((s) => ({ ...s, ...p }));

  const pickCardio = (mode: CardioMode | null) => {
    const next: CardioLog | null = mode && {
      mode,
      minutes: cardio?.minutes ?? chart.slots['5'].durationSec / 60,
    };
    patch({ cardio: next });
  };

  const save = async () => {
    const cardioDone = !!cardio && METRICS[cardio.mode].some(([key]) => (cardio[key] ?? 0) > 0);
    if (!session.date || session.date > localDay()) {
      return setError('Choose a date that is not in the future.');
    }
    if (cardio && !cardioDone) return setError('Enter an amount for cardio, or choose No cardio.');
    if (!hasStrengthWork(session) && !cardio) {
      return setError('Enter reps for at least one exercise, or some cardio.');
    }
    setSaving(true);
    try {
      await onSave({ ...session, notes: session.notes?.trim() || undefined });
    } catch {
      setError('Could not save on this device. Nothing was lost; try again.');
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-navy-200">{positionLabel(session)}</p>
      </div>

      <label className="card block space-y-2 text-sm font-semibold">
        <span>Date</span>
        <input
          type="date"
          className="field"
          max={localDay()}
          value={session.date}
          onChange={(e) => patch({ date: e.target.value })}
        />
      </label>

      <section className="card space-y-5">
        {STRENGTH_SLOTS.map((slot) => {
          const exercise = chart.slots[slot];
          return (
            <div key={slot} className="space-y-2">
              <h2 className="text-sm font-semibold">{exercise.name}</h2>
              <RepInput
                label={exercise.name}
                target={exercise.targets[session.level - 1]}
                value={session.reps[slot]}
                onChange={(v) => setSession((s) => ({ ...s, reps: { ...s.reps, [slot]: v } }))}
              />
            </div>
          );
        })}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-semibold">Cardio</h2>
        <CardioPicker value={cardio?.mode ?? null} onChange={pickCardio} />
        {cardio && (
          <div className="grid grid-cols-2 gap-3">
            {METRICS[cardio.mode].map(([key, label]) => (
              <label key={key} className="space-y-1 text-sm text-navy-200">
                <span>{label}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  className="field"
                  value={cardio[key] ?? ''}
                  onChange={(e) =>
                    patch({
                      cardio: {
                        ...cardio,
                        [key]: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
        )}
      </section>

      <label className="card block space-y-2 text-sm font-semibold">
        <span>Notes (optional)</span>
        <textarea
          className="field font-normal"
          rows={2}
          value={session.notes ?? ''}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </label>

      <p role="alert" className="text-sm font-semibold text-gold-400">
        {error}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button className="btn-primary" disabled={saving} onClick={save}>
          Save session
        </button>
      </div>
      {onDelete && (
        <button className="btn w-full text-navy-200 hover:text-white" onClick={onDelete}>
          Delete session
        </button>
      )}
    </div>
  );
};
