import React from 'react';
import { Minus, Plus } from 'lucide-react';

export const RepInput: React.FC<{
  label: string;
  target: number;
  value: number | null;
  onChange: (value: number | null) => void;
}> = ({ label, target, value, onChange }) => (
  <div className="flex flex-wrap items-center gap-2">
    <button
      type="button"
      className="btn-secondary px-3"
      aria-label={`One fewer: ${label}`}
      disabled={!value}
      onClick={() => onChange(Math.max(0, (value ?? 0) - 1))}
    >
      <Minus className="h-4 w-4" />
    </button>
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={999}
      placeholder="–"
      aria-label={`Reps: ${label}`}
      className="field !w-16 text-center font-bold tabular-nums"
      value={value ?? ''}
      onChange={(e) =>
        onChange(
          e.target.value === ''
            ? null
            : Math.min(999, Math.max(0, Math.round(Number(e.target.value))))
        )
      }
    />
    <button
      type="button"
      className="btn-secondary px-3"
      aria-label={`One more: ${label}`}
      onClick={() => onChange(Math.min(999, (value ?? 0) + 1))}
    >
      <Plus className="h-4 w-4" />
    </button>
    <button
      type="button"
      aria-label={`Hit target of ${target}: ${label}`}
      className={value !== null && value >= target ? 'btn-primary' : 'btn-secondary'}
      onClick={() => onChange(target)}
    >
      Hit {target}
    </button>
  </div>
);
