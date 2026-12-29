import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useWorkoutRepository } from '../../data/context/RepositoryContext';
import { parseSnapshot } from '../../data/snapshot';

export const SettingsView: React.FC = () => {
  const repo = useWorkoutRepository();
  const [message, setMessage] = useState('');

  const handleExport = async () => {
    try {
      const snapshot = await repo.exportSnapshot();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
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
      if (
        window.confirm(
          `Replace all 5BX data on this device with this backup (sessions: ${count})?`
        )
      ) {
        await repo.importSnapshot(snapshot);
        setMessage(`Backup restored (sessions: ${count}).`);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      input.value = ''; // lets the same file be chosen again
    }
  };

  return (
    <section className="card">
      <h2 className="text-xl font-bold">Backup</h2>
      <p className="mt-1 text-sm text-navy-200">
        Your data is stored only in this browser. Export a backup to keep it safe or
        move it to another device.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-navy-950 hover:bg-orange-400"
        >
          <Download className="h-4 w-4" aria-hidden /> Export
        </button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-navy-700 px-4 py-3 text-sm font-bold focus-within:ring-2 focus-within:ring-orange-500 hover:bg-navy-800">
          <Upload className="h-4 w-4" aria-hidden /> Import
          <input
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
            className="sr-only"
          />
        </label>
      </div>
      <p role="status" className="mt-4 text-sm text-orange-400">
        {message}
      </p>
    </section>
  );
};
