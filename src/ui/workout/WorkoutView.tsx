import React, { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, SkipForward } from 'lucide-react';
import { SlotId, STRENGTH_SLOTS, StrengthSlot } from '../../domain/models/types';
import {
  CARDIO_AMOUNTS,
  CARDIO_LABELS,
  cardioTarget,
  findChart,
  SLOT_LABELS,
} from '../../domain/catalog/program';
import { hasStrengthWork } from '../../domain/engine/progression';
import { isFinished, pause, resume, skip, tick, TimerState } from '../../domain/engine/timer';
import { useBackHandler } from '../backStack';
import { useDialog } from '../components/DialogProvider';
import { HowTo } from '../components/HowTo';
import { RepInput } from '../components/RepInput';
import { cardioTargetLabel, clock, minSec, positionLabel } from '../format';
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
  const over = !!phase.open && timer.remainingMs <= 0;
  const updateTimer = (fn: (t: TimerState, now: number) => TimerState) =>
    setDraft((d) => advance(d, fn(d.timer, Date.now())));

  // Done and Start now share a spot, so an accidental double tap must not trigger both.
  const lastPress = useRef(0);
  const next = () => {
    const now = Date.now();
    if (now - lastPress.current < 800) return;
    lastPress.current = now;
    unlockAudio();
    updateTimer(skip);
  };

  useWakeLock(running);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => updateTimer(tick), 200);
    return () => clearInterval(id);
  }, [running]);

  // Once a second is enough to restore from.
  useEffect(() => saveDraft(draft), [timer.index, running, seconds, reps, draft.cardioAmount]);

  const lastIndex = useRef(timer.index);
  useEffect(() => {
    if (lastIndex.current === timer.index) return;
    lastIndex.current = timer.index;
    if (!sound) return;
    if (finished) playCue('end');
    else playCue(phase.kind === 'work' ? 'start' : 'count');
  }, [timer.index]);
  useEffect(() => {
    if (sound && running && phase.kind === 'prep' && seconds <= 3 && seconds > 0) playCue('count');
  }, [seconds, timer.index]);

  // Time limit reached; the exercise carries on.
  useEffect(() => {
    if (sound && running && over) playCue('end');
  }, [over]);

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
  const mode = cardioMode ?? 'indoor';
  const cardioGoal = cardioTarget(position, mode).amount;
  const nameOf = (slot: SlotId) => (slot === '5' ? CARDIO_LABELS[mode] : chart.slots[slot].name);
  const describe = (slot: SlotId) =>
    slot === '5' ? chart.slots['5'].modes[mode].description : chart.slots[slot].description;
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
          {!running
            ? 'Paused'
            : prep
              ? 'Get ready'
              : over
                ? 'Over time, finish your target'
                : SLOT_LABELS[phase.slot]}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{nameOf(phase.slot)}</h1>
        <p
          role="timer"
          className={`my-2 text-8xl font-black tabular-nums ${prep || over ? 'text-gold-400' : 'text-white'}`}
        >
          {clock(timer.remainingMs)}
        </p>
        {phase.slot === '5' ? (
          <p className="text-lg font-bold">{cardioTargetLabel(position, mode)}</p>
        ) : (
          <p className="text-lg">
            <strong>{targetOf(phase.slot)} reps</strong> in{' '}
            {minSec(chart.slots[phase.slot].durationSec)}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <button className="btn-primary w-full !min-h-[88px] !text-2xl" onClick={next}>
          {prep ? <SkipForward className="h-7 w-7" /> : <Check className="h-7 w-7" />}
          {prep ? 'Start now' : 'Done'}
        </button>
        <button
          className="btn-secondary w-full"
          onClick={() => {
            unlockAudio();
            updateTimer(running ? pause : resume);
          }}
        >
          {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          {running ? 'Pause' : 'Resume'}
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
          <p className="text-xs text-navy-200">
            Only change this if you do more or fewer than the target.
          </p>
        </section>
      )}

      {!prep && phase.slot === '5' && mode !== 'run' && cardioGoal !== null && (
        <section className="card space-y-3">
          <h2 className="text-sm font-semibold">{CARDIO_AMOUNTS[mode].label}</h2>
          <RepInput
            label={CARDIO_LABELS[mode]}
            noun={CARDIO_AMOUNTS[mode].label}
            target={cardioGoal}
            preset={cardioGoal}
            step={mode === 'row' ? 25 : 10}
            max={9999}
            value={draft.cardioAmount}
            onChange={(cardioAmount) => setDraft((d) => ({ ...d, cardioAmount }))}
          />
        </section>
      )}

      {earlier.length > 0 && (
        <section className="space-y-4 border-t border-navy-800 pt-4">
          <h2 className="text-sm font-semibold text-navy-200">Finished exercises</h2>
          {earlier.map((slot) => (
            <div key={slot} className="space-y-2">
              <h3 className="flex justify-between gap-3 text-sm">
                <span>{nameOf(slot)}</span>
                <span className="shrink-0 text-navy-200">
                  {minSec(Math.round((timer.workedMs[slot] ?? 0) / 1000))} of{' '}
                  {minSec(chart.slots[slot].durationSec)}
                </span>
              </h3>
              {repInput(slot)}
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
