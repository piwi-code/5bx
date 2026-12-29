import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { AppSettings } from '../../domain/models/types';
import { useWorkoutRepository } from '../../data/context/RepositoryContext';
import { useDialog } from '../components/DialogProvider';
import { parseSnapshot } from '../../data/snapshot';

const GAP_OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90];

export const SettingsView: React.FC<{
  settings: AppSettings;
  onSettings: (settings: AppSettings) => void;
  onImported: () => Promise<void>;
}> = ({ settings, onSettings, onImported }) => {
  const repo = useWorkoutRepository();
  const ask = useDialog();
  const [message, setMessage] = useState('');

  const handleExport = async () => {
    try {
      const snapshot = await repo.exportSnapshot();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `5bx-backup-${snapshot.exportedAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Backup exported.');
    } catch {
      setMessage('Could not read the data on this device.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const snapshot = parseSnapshot(await file.text());
      const count = snapshot.sessions.length;
      const answer = await ask({
        title: 'Restore this backup?',
        message: `It replaces all 5BX data on this device. Sessions in the backup: ${count}.`,
        actions: [{ label: 'Restore', value: 'restore' }],
        dismissLabel: 'Cancel',
      });
      if (answer) {
        await repo.importSnapshot(snapshot);
        await onImported();
        setMessage(`Backup restored (sessions: ${count}).`);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      input.value = ''; // lets the same file be chosen again
    }
  };

  return (
    <div className="space-y-4">
      <label className="card flex cursor-pointer items-center justify-between gap-3">
        <span>
          <span className="block font-bold">Timer sounds</span>
          <span className="text-sm text-navy-200">Chimes at the start and end of each slot</span>
        </span>
        <input
          type="checkbox"
          className="h-6 w-6 accent-gold-500"
          checked={settings.sound}
          onChange={(e) => onSettings({ ...settings, sound: e.target.checked })}
        />
      </label>
      <label className="card flex items-center justify-between gap-3">
        <span>
          <span className="block font-bold">Time between exercises</span>
          <span className="text-sm text-navy-200">
            To get into position. The first exercise starts after 10 seconds at most.
          </span>
        </span>
        <select
          className="field !w-28 shrink-0"
          value={settings.gapSec}
          onChange={(e) => onSettings({ ...settings, gapSec: Number(e.target.value) })}
        >
          {GAP_OPTIONS.map((sec) => (
            <option key={sec} value={sec}>
              {sec} sec
            </option>
          ))}
        </select>
      </label>
      <section className="card">
        <h2 className="text-xl font-bold">Backup</h2>
        <p className="mt-1 text-sm text-navy-200">
          Your data is stored only in this browser. Export a backup to keep it safe or move it to
          another device.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={handleExport} className="btn-primary">
            <Download className="h-4 w-4" aria-hidden /> Export
          </button>
          <label className="btn-secondary cursor-pointer focus-within:ring-2 focus-within:ring-gold-400">
            <Upload className="h-4 w-4" aria-hidden /> Import
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="sr-only"
            />
          </label>
        </div>
        <p role="status" className="mt-4 text-sm text-gold-400">
          {message}
        </p>
      </section>
    </div>
  );
};
