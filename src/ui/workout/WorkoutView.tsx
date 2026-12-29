import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { SlotId, STRENGTH_SLOTS, StrengthSlot } from '../../domain/models/types';
import { CARDIO_LABELS, findChart, SLOT_LABELS } from '../../domain/catalog/program';
import { hasStrengthWork } from '../../domain/engine/progression';
import { isFinished, pause, resume, skip, tick, TimerState } from '../../domain/engine/timer';
import { useBackHandler } from '../backStack';
import { useDialog } from '../components/DialogProvider';
import { HowTo } from '../components/HowTo';
import { RepInput } from '../components/RepInput';
import { clock, positionLabel } from '../format';
import { playCue, unlockAudio } from './cues';
import { advance, draftToSession, saveDraft, WorkoutDraft } from './draft';
import { useWakeLock } from './useWakeLock';

export const WorkoutView: React.FC<{
  initial: WorkoutDraft;
  sound: boolean;
  onFinish: (draft: WorkoutDraft) => void;
  onDiscard: () => void;
}> = ({ initial, sound, onFinish, onDiscard }) => {
  const ask = useDialog();
  const [draft, setDraft] = useState(initial);
  const { timer, reps, position, cardioMode } = draft;
  const running = timer.endsAt !== null;
  const finished = isFinished(timer);
  const seconds = Math.ceil(timer.remainingMs / 1000);
  const phase = timer.phases[Math.min(timer.index, timer.phases.length - 1)];
  const updateTimer = (fn: (t: TimerState, now: number) => TimerState) =>
    setDraft((d) => advance(d, fn(d.timer, Date.now())));

  useWakeLock(running);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => updateTimer(tick), 200);
    return () => clearInterval(id);
  }, [running]);

  // Once a second is enough to restore from.
  useEffect(() => saveDraft(draft), [timer.index, running, seconds, reps]);

  const lastIndex = useRef(timer.index);
  useEffect(() => {
    if (lastIndex.current === timer.index) return;
    lastIndex.current = timer.index;
    if (sound) playCue(!finished && phase.kind === 'work' ? 'start' : 'end');
  }, [timer.index]);
  useEffect(() => {
    if (sound && running && phase.kind === 'prep' && seconds <= 3 && seconds > 0) playCue('count');
  }, [seconds, timer.index]);

  useEffect(() => {
    if (finished) onFinish(draft);
  }, [finished]);
  const endSession = async () => {
    // Finishing the current slot keeps the time already spent on it.
    const paused = pause(timer, Date.now());
    const skipped = skip(paused, Date.now());
    const ended = { ...draft, timer: { ...skipped, index: skipped.phases.length, endsAt: null } };
    updateTimer(pause);
    const result = draftToSession(ended);
    const worthSaving = hasStrengthWork(result) || result.cardio !== null;
    const answer = await ask({
      title: 'End this session?',
      message: worthSaving ? undefined : 'Nothing has been recorded yet.',
      actions: [
        ...(worthSaving ? [{ label: 'Save and finish', value: 'save' as const }] : []),
        { label: 'Discard session', value: 'discard' as const },
      ],
      dismissLabel: 'Keep going',
    });
    if (answer === 'save') onFinish(ended);
    if (answer === 'discard') onDiscard();
  };
  useBackHandler(!finished, endSession);
  if (finished) return null;

  const chart = findChart(position.chartId);
  const nameOf = (slot: SlotId) =>
    slot === '5' ? CARDIO_LABELS[cardioMode ?? 'indoor'] : chart.slots[slot].name;
  const describe = (slot: SlotId) =>
    slot === '5' ? chart.slots['5'].modes[cardioMode ?? 'indoor'] : chart.slots[slot].description;
  const targetOf = (slot: StrengthSlot) => chart.slots[slot].targets[position.level - 1];

  const prep = phase.kind === 'prep';
  const current = !prep && phase.slot !== '5' ? phase.slot : null;
  const earlier = STRENGTH_SLOTS.filter((slot) => slot < phase.slot).reverse();
  const repInput = (slot: StrengthSlot, preset?: number) => (
    <RepInput
      label={nameOf(slot)}
      target={targetOf(slot)}
      preset={preset}
      value={reps[slot]}
      onChange={(v) => setDraft((d) => ({ ...d, reps: { ...d.reps, [slot]: v } }))}
    />
  );
  const slots = timer.phases.filter((p) => p.kind === 'work').map((p) => p.slot);

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-4 py-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-200">{positionLabel(position)}</p>
        <button className="btn-secondary" onClick={endSession}>
          End
        </button>
      </div>

      <div className="flex gap-1.5" aria-label={`Slot ${phase.slot} of ${slots.length}`} role="img">
        {slots.map((s) => (
          <span
            key={s}
            className={`h-1.5 flex-1 rounded-full ${
              s < phase.slot || (s === phase.slot && !prep) ? 'bg-gold-500' : 'bg-navy-800'
            }`}
          />
        ))}
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold text-gold-400">
          {!running ? 'Paused' : prep ? 'Get ready' : SLOT_LABELS[phase.slot]}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{nameOf(phase.slot)}</h1>
        <p
          role="timer"
          className={`my-2 text-8xl font-black tabular-nums ${prep ? 'text-gold-400' : 'text-white'}`}
        >
          {clock(timer.remainingMs)}
        </p>
        {phase.slot !== '5' && (
          <p className="text-lg">
            Target: <strong>{targetOf(phase.slot)} reps</strong>
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          className="btn-primary !min-h-[56px]"
          onClick={() => {
            unlockAudio();
            updateTimer(running ? pause : resume);
          }}
        >
          {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          {running ? 'Pause' : 'Resume'}
        </button>
        <button className="btn-secondary !min-h-[56px]" onClick={() => updateTimer(skip)}>
          <SkipForward className="h-5 w-5" />
          {prep ? 'Start now' : 'Next slot'}
        </button>
      </div>

      <div className="card">
        <HowTo key={phase.slot} startOpen text={describe(phase.slot)} />
      </div>

      {/* Keyed by slot so nothing carries over from one exercise to the next. */}
      {current && (
        <section key={current} className="card space-y-3">
          <h2 className="text-sm font-semibold">Reps done</h2>
          {repInput(current, targetOf(current))}
          <p className="text-xs text-navy-200">Only change this if you miss or beat the target.</p>
        </section>
      )}

      {earlier.length > 0 && (
        <section className="space-y-4 border-t border-navy-800 pt-4">
          <h2 className="text-sm font-semibold text-navy-200">Finished exercises</h2>
          {earlier.map((slot) => (
            <div key={slot} className="space-y-2">
              <h3 className="text-sm">{nameOf(slot)}</h3>
              {repInput(slot)}
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
