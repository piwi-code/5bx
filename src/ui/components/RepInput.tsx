import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export const RepInput: React.FC<{
  label: string;
  target: number;
  value: number | null;
  /** Shown until a value is entered. */
  preset?: number;
  noun?: string;
  step?: number;
  max?: number;
  onChange: (value: number | null) => void;
}> = ({ label, target, value, preset, noun = 'Reps', step = 1, max = 999, onChange }) => {
  // Lets the box be emptied for typing without the preset jumping back in.
  const [cleared, setCleared] = useState(false);
  const shown = value ?? (cleared ? null : (preset ?? null));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn-secondary px-3"
        aria-label={`${step === 1 ? 'One' : step} fewer: ${label}`}
        disabled={!shown}
        onClick={() => onChange(Math.max(0, (shown ?? 0) - step))}
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        placeholder="–"
        aria-label={`${noun}: ${label}`}
        className={`field ${max > 999 ? '!w-24' : '!w-16'} text-center font-bold tabular-nums`}
        value={shown ?? ''}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setCleared(e.target.value === '');
          onChange(
            e.target.value === ''
              ? null
              : Math.min(max, Math.max(0, Math.round(Number(e.target.value))))
          );
        }}
      />
      <button
        type="button"
        className="btn-secondary px-3"
        aria-label={`${step === 1 ? 'One' : step} more: ${label}`}
        onClick={() => onChange(Math.min(max, (shown ?? 0) + step))}
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={`Hit target of ${target}: ${label}`}
        className={shown !== null && shown >= target ? 'btn-primary' : 'btn-secondary'}
        onClick={() => onChange(target)}
      >
        Hit {target.toLocaleString()}
      </button>
    </div>
  );
};
