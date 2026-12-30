import React, { useState } from 'react';
import { CardioLog, CardioMode, STRENGTH_SLOTS, WorkoutSession } from '../../domain/models/types';
import { CARDIO_AMOUNTS, cardioTarget, findChart } from '../../domain/catalog/program';
import { localDay } from '../../domain/engine/dates';
import { hasStrengthWork } from '../../domain/engine/progression';
import { useBackHandler } from '../backStack';
import { CardioPicker } from '../components/CardioPicker';
import { useDialog } from '../components/DialogProvider';
import { RepInput } from '../components/RepInput';
import { EMPTY_TIMES } from '../workout/draft';
import { cardioSeconds, cardioTargetLabel, positionLabel } from '../format';

const NumberField: React.FC<{
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}> = ({ label, value, onChange }) => (
  <label className="space-y-1 text-sm text-navy-200">
    <span>{label}</span>
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      className="field"
      value={value ?? ''}
      onFocus={(e) => e.target.select()}
      onChange={(e) =>
        onChange(e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))
      }
    />
  </label>
);

/** Quick Log and editing a past session. */
export const LogView: React.FC<{
  title: string;
  initial: WorkoutSession;
  initialError?: string;
  onSave: (session: WorkoutSession) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
}> = ({ title, initial, initialError = '', onSave, onCancel, onDelete }) => {
  const [session, setSession] = useState(initial);
  const [error, setError] = useState(initialError);
  const [saving, setSaving] = useState(false);
  const chart = findChart(session.chartId);
  const { cardio } = session;
  const patch = (p: Partial<WorkoutSession>) => setSession((s) => ({ ...s, ...p }));

  const pickCardio = (mode: CardioMode | null) => {
    if (!mode) return patch({ cardio: null });
    const { amount, limitSec } = cardioTarget(session, mode);
    patch({ cardio: { mode, seconds: limitSec, [CARDIO_AMOUNTS[mode].key]: amount ?? undefined } });
  };
  const patchCardio = (p: Partial<CardioLog>) =>
    setSession((s) => ({ ...s, cardio: s.cardio && { ...s.cardio, ...p } }));

  const seconds = cardio ? cardioSeconds(cardio) : undefined;
  const setCardioTime = (min = 0, sec = 0) =>
    patchCardio({
      seconds: Math.round(min) * 60 + Math.min(59, Math.round(sec)),
      minutes: undefined,
    });

  const times = session.times ?? EMPTY_TIMES;
  const hasBlanks = STRENGTH_SLOTS.some((s) => session.reps[s] === null || times[s] === null);
  const fillInTime = () => {
    const reps = { ...session.reps };
    const filled = { ...times };
    for (const slot of STRENGTH_SLOTS) {
      reps[slot] ??= chart.slots[slot].targets[session.level - 1];
      filled[slot] ??= chart.slots[slot].durationSec;
    }
    patch({ reps, times: filled });
  };

  const ask = useDialog();
  const cancel = async () => {
    const changed = JSON.stringify(session) !== JSON.stringify(initial) || initialError !== '';
    const discard =
      !changed ||
      (await ask({
        title: 'Discard your changes?',
        actions: [{ label: 'Discard', value: 'discard' }],
        dismissLabel: 'Keep editing',
      }));
    if (discard) onCancel();
  };
  useBackHandler(true, cancel);

  const save = async () => {
    const cardioDone =
      !!cardio &&
      ((cardioSeconds(cardio) ?? 0) > 0 || (cardio[CARDIO_AMOUNTS[cardio.mode].key] ?? 0) > 0);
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
    <div className="mx-auto max-w-2xl space-y-4 px-4 pb-5">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-navy-800 bg-navy-950 px-4 py-3">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-sm text-navy-200">{positionLabel(session)}</p>
        </div>
        <button className="btn-secondary" onClick={cancel}>
          Cancel
        </button>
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
        {hasBlanks && (
          <button className="btn-secondary w-full" onClick={fillInTime}>
            Fill blanks: target reps, done in time
          </button>
        )}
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
              <label className="flex items-center gap-2 text-sm text-navy-200">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="–"
                  aria-label={`Seconds taken: ${exercise.name}`}
                  className="field !w-20 text-center tabular-nums"
                  value={times[slot] ?? ''}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const seconds =
                      e.target.value === ''
                        ? null
                        : Math.max(0, Math.round(Number(e.target.value)));
                    setSession((s) => ({
                      ...s,
                      times: { ...EMPTY_TIMES, ...s.times, [slot]: seconds },
                    }));
                  }}
                />
                seconds (limit {exercise.durationSec})
              </label>
            </div>
          );
        })}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-semibold">Cardio</h2>
        <CardioPicker value={cardio?.mode ?? null} onChange={pickCardio} />
        {cardio && (
          <>
            <p className="text-sm text-navy-200">
              Target: {cardioTargetLabel(session, cardio.mode)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label={CARDIO_AMOUNTS[cardio.mode].label}
                value={cardio[CARDIO_AMOUNTS[cardio.mode].key]}
                onChange={(v) => patchCardio({ [CARDIO_AMOUNTS[cardio.mode].key]: v })}
              />
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="Min"
                  value={seconds === undefined ? undefined : Math.floor(seconds / 60)}
                  onChange={(v) => setCardioTime(v, seconds === undefined ? 0 : seconds % 60)}
                />
                <NumberField
                  label="Sec"
                  value={seconds === undefined ? undefined : seconds % 60}
                  onChange={(v) => setCardioTime(Math.floor((seconds ?? 0) / 60), v)}
                />
              </div>
            </div>
          </>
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
        <button className="btn-secondary" onClick={cancel}>
          Cancel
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
