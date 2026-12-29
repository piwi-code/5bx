import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { SlotId, StrengthSlot } from '../../domain/models/types';
import { CARDIO_LABELS, findChart, SLOT_LABELS } from '../../domain/catalog/program';
import { isFinished, pause, resume, skip, tick, TimerState } from '../../domain/engine/timer';
import { HowTo } from '../components/HowTo';
import { RepInput } from '../components/RepInput';
import { clock, positionLabel } from '../format';
import { playCue, unlockAudio } from './cues';
import { saveDraft, WorkoutDraft } from './draft';
import { useWakeLock } from './useWakeLock';

export const WorkoutView: React.FC<{
  initial: WorkoutDraft;
  sound: boolean;
  onFinish: (draft: WorkoutDraft) => void;
}> = ({ initial, sound, onFinish }) => {
  const [draft, setDraft] = useState(initial);
  const { timer, reps, position, cardioMode } = draft;
  const running = timer.endsAt !== null;
  const finished = isFinished(timer);
  const seconds = Math.ceil(timer.remainingMs / 1000);
  const phase = timer.phases[Math.min(timer.index, timer.phases.length - 1)];
  const updateTimer = (fn: (t: TimerState, now: number) => TimerState) =>
    setDraft((d) => ({ ...d, timer: fn(d.timer, Date.now()) }));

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
  if (finished) return null;

  const chart = findChart(position.chartId);
  const nameOf = (slot: SlotId) =>
    slot === '5' ? CARDIO_LABELS[cardioMode ?? 'indoor'] : chart.slots[slot].name;
  const describe = (slot: SlotId) =>
    slot === '5' ? chart.slots['5'].modes[cardioMode ?? 'indoor'] : chart.slots[slot].description;
  const targetOf = (slot: StrengthSlot) => chart.slots[slot].targets[position.level - 1];

  const prep = phase.kind === 'prep';
  // During the gap, reps entered belong to the slot just finished.
  const repSlot = (prep ? String(Number(phase.slot) - 1) : phase.slot) as SlotId | '0';
  const slots = timer.phases.filter((p) => p.kind === 'work').map((p) => p.slot);

  const endSession = () => {
    updateTimer(pause);
    if (window.confirm('End this session now? You can review it before saving.')) {
      // Finishing the current slot keeps the time already spent on it.
      const ended = skip(pause(timer, Date.now()), Date.now());
      onFinish({ ...draft, timer: { ...ended, index: ended.phases.length, endsAt: null } });
    }
  };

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
        <HowTo key={phase.slot} text={describe(phase.slot)} />
      </div>

      {repSlot !== '0' && repSlot !== '5' && (
        <div className="card space-y-3">
          <p className="text-sm font-semibold">Reps done: {nameOf(repSlot)}</p>
          <RepInput
            label={nameOf(repSlot)}
            target={targetOf(repSlot)}
            value={reps[repSlot]}
            onChange={(v) => setDraft((d) => ({ ...d, reps: { ...d.reps, [repSlot]: v } }))}
          />
          <p className="text-xs text-navy-200">You can also fill this in at the end.</p>
        </div>
      )}
    </div>
  );
};
