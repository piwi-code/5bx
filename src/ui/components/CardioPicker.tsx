import React from 'react';
import { CARDIO_MODES, CardioMode } from '../../domain/models/types';
import { CARDIO_LABELS } from '../../domain/catalog/program';

export const CardioPicker: React.FC<{
  value: CardioMode | null;
  onChange: (mode: CardioMode | null) => void;
}> = ({ value, onChange }) => (
  <div role="group" aria-label="Cardio type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {[...CARDIO_MODES, null].map((mode) => (
      <button
        key={mode ?? 'none'}
        type="button"
        aria-pressed={value === mode}
        className={value === mode ? 'btn-primary' : 'btn-secondary'}
        onClick={() => onChange(mode)}
      >
        {mode ? CARDIO_LABELS[mode] : 'No cardio'}
      </button>
    ))}
  </div>
);
