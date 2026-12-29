import React, { useEffect, useState } from 'react';
import { BookOpen, Settings, Timer, TrendingUp } from 'lucide-react';
import { AppSettings, WorkoutSession } from '../domain/models/types';
import { DEFAULT_SETTINGS } from '../domain/catalog/program';
import { moveTo, unlockProgress } from '../domain/engine/progression';
import { useWorkoutRepository } from '../data/context/RepositoryContext';
import { GuideView } from './views/GuideView';
import { LogView } from './views/LogView';
import { ProgressView } from './views/ProgressView';
import { SettingsView } from './views/SettingsView';
import { TodayView } from './views/TodayView';
import { unlockAudio } from './workout/cues';
import {
  draftToSession,
  emptySession,
  loadDraft,
  newDraft,
  saveDraft,
  WorkoutDraft,
} from './workout/draft';
import { WorkoutView } from './workout/WorkoutView';

const PAGES = [
  { id: 'TODAY', label: 'Today', icon: Timer },
  { id: 'PROGRESS', label: 'Progress', icon: TrendingUp },
  { id: 'GUIDE', label: 'Guide', icon: BookOpen },
  { id: 'SETTINGS', label: 'Settings', icon: Settings },
] as const;

type PageId = (typeof PAGES)[number]['id'];

/** Full-screen steps that cover the tabs. */
type Activity =
  | { kind: 'workout'; draft: WorkoutDraft }
  | { kind: 'log'; source: 'workout' | 'quick' | 'edit'; session: WorkoutSession };

const LOG_COPY = {
  workout: { title: 'Review session', cancel: 'Discard' },
  quick: { title: 'Quick log', cancel: 'Cancel' },
  edit: { title: 'Edit session', cancel: 'Cancel' },
};

export const App: React.FC = () => {
  const repo = useWorkoutRepository();
  const [page, setPage] = useState<PageId>('TODAY');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [error, setError] = useState('');
  const [activity, setActivity] = useState<Activity | null>(() => {
    const draft = loadDraft();
    return draft && { kind: 'workout', draft };
  });

  const reload = async () => {
    const [loadedSettings, loadedSessions] = await Promise.all([
      repo.getSettings(),
      repo.getSessions(),
    ]);
    setSettings(loadedSettings ?? DEFAULT_SETTINGS);
    setSessions(loadedSessions);
  };

  useEffect(() => {
    reload().catch(() =>
      setError('Could not open storage in this browser. Private browsing can cause this.')
    );
  }, []);
  // Braces matter: newer browsers return a promise from scrollTo, which React would call as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, activity]);

  if (!settings) {
    return <p className="p-6 text-sm text-navy-200">{error || 'Loading…'}</p>;
  }

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    repo
      .saveSettings(next)
      .then(() => setError(''))
      .catch(() => setError('Could not save that change on this device.'));
  };

  const closeActivity = () => {
    saveDraft(null);
    setActivity(null);
  };

  const saveSession = async (session: WorkoutSession) => {
    await repo.saveSession(session);
    setSessions(await repo.getSessions());
    // Ask the browser not to evict the data when space runs low.
    void navigator.storage?.persist?.();
    closeActivity();
  };

  const deleteSession = async (id: string) => {
    if (!window.confirm('Delete this session? This cannot be undone.')) return;
    try {
      await repo.deleteSession(id);
      setSessions(await repo.getSessions());
      closeActivity();
    } catch {
      window.alert('Could not delete the session.');
    }
  };

  if (activity?.kind === 'workout') {
    return (
      <WorkoutView
        initial={activity.draft}
        sound={settings.sound}
        onFinish={(draft) => {
          saveDraft(draft);
          setActivity({ kind: 'log', source: 'workout', session: draftToSession(draft) });
        }}
      />
    );
  }

  if (activity?.kind === 'log') {
    const { source, session } = activity;
    return (
      <LogView
        title={LOG_COPY[source].title}
        cancelLabel={LOG_COPY[source].cancel}
        initial={session}
        onSave={saveSession}
        onCancel={() => {
          if (source !== 'workout' || window.confirm('Discard this session?')) closeActivity();
        }}
        onDelete={source === 'edit' ? () => deleteSession(session.id) : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen pb-28">
      <header className="border-b border-navy-800 bg-navy-900">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <img src="./icon.svg" alt="" className="h-9 w-9 rounded-lg" />
          <h1 className="text-lg font-extrabold tracking-tight">
            5<span className="text-gold-500">BX</span>
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-5">
        {error && (
          <p role="alert" className="mb-4 text-sm font-semibold text-gold-400">
            {error}
          </p>
        )}
        {page === 'TODAY' && (
          <TodayView
            settings={settings}
            sessions={sessions}
            onStart={() => {
              unlockAudio();
              setActivity({
                kind: 'workout',
                draft: newDraft(settings.position, settings.cardioMode),
              });
            }}
            onQuickLog={() =>
              setActivity({
                kind: 'log',
                source: 'quick',
                session: emptySession(settings.position),
              })
            }
            onMove={(target) => updateSettings(moveTo(target, settings))}
            onStay={() =>
              updateSettings({
                ...settings,
                dismissed: unlockProgress(sessions, settings).triggers,
              })
            }
            onCardioMode={(cardioMode) => updateSettings({ ...settings, cardioMode })}
          />
        )}
        {page === 'PROGRESS' && (
          <ProgressView
            sessions={sessions}
            onEdit={(session) => setActivity({ kind: 'log', source: 'edit', session })}
          />
        )}
        {page === 'GUIDE' && <GuideView />}
        {page === 'SETTINGS' && (
          <SettingsView settings={settings} onSettings={updateSettings} onImported={reload} />
        )}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 border-t border-navy-800 bg-navy-900 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 p-1.5">
          {PAGES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              aria-current={page === id ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
                page === id ? 'bg-gold-500 text-navy-950' : 'text-navy-200 hover:bg-navy-800'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
