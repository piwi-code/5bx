import React, { useEffect, useState } from 'react';
import { BookOpen, Settings, Timer, TrendingUp } from 'lucide-react';
import { AppSettings, Position, WorkoutSession } from '../domain/models/types';
import { DEFAULT_SETTINGS } from '../domain/catalog/program';
import { moveTo, unlockProgress } from '../domain/engine/progression';
import { useWorkoutRepository } from '../data/context/RepositoryContext';
import { useBackHandler } from './backStack';
import { useDialog } from './components/DialogProvider';
import { LevelUpBanner } from './components/LevelUpBanner';
import { positionLabel } from './format';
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

/** Full-screen steps that cover the tabs. Log source 'workout' is only for a failed save. */
type Activity =
  | { kind: 'workout'; draft: WorkoutDraft }
  | { kind: 'log'; source: 'workout' | 'quick' | 'edit'; session: WorkoutSession };

const LOG_TITLES = {
  workout: 'Save session',
  quick: 'Quick log',
  edit: 'Edit session',
};

export const App: React.FC = () => {
  const repo = useWorkoutRepository();
  const [page, setPage] = useState<PageId>('TODAY');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const ask = useDialog();
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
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
    // Defaults fill in settings added since this device last saved.
    setSettings({ ...DEFAULT_SETTINGS, ...loadedSettings });
    setSessions(loadedSessions);
  };

  useEffect(() => {
    reload().catch(() =>
      setError('Could not open storage in this browser. Private browsing can cause this.'),
    );
  }, []);
  // Braces matter: newer browsers return a promise from scrollTo, which React would call as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, activity]);

  useBackHandler(page !== 'TODAY', () => setPage('TODAY'));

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
    setPage('PROGRESS');
    closeActivity();
  };

  const deleteSession = async (id: string) => {
    const answer = await ask({
      title: 'Delete this session?',
      message: 'This cannot be undone.',
      actions: [{ label: 'Delete', value: 'delete' }],
      dismissLabel: 'Keep it',
    });
    if (!answer) return;
    try {
      await repo.deleteSession(id);
      setSessions(await repo.getSessions());
      closeActivity();
    } catch {
      closeActivity();
      setError('Could not delete the session.');
    }
  };

  const finishWorkout = async (draft: WorkoutDraft) => {
    saveDraft(draft);
    const session = draftToSession(draft);
    try {
      await saveSession(session);
      setJustSavedId(session.id);
    } catch {
      setActivity({ kind: 'log', source: 'workout', session });
    }
  };

  const selectLevel = async (target: Position) => {
    const answer = await ask({
      title: `Move to ${positionLabel(target)}?`,
      message: 'Your streak and session count towards the next level restart.',
      actions: [{ label: 'Move', value: 'move' }],
      dismissLabel: 'Cancel',
    });
    if (answer) updateSettings(moveTo(target, settings));
  };

  if (activity?.kind === 'workout') {
    return (
      <WorkoutView
        initial={activity.draft}
        sound={settings.sound}
        onFinish={finishWorkout}
        onDiscard={closeActivity}
      />
    );
  }

  if (activity?.kind === 'log') {
    const { source, session } = activity;
    return (
      <LogView
        title={LOG_TITLES[source]}
        initialError={
          source === 'workout' ? 'Could not save on this device. Try saving again.' : undefined
        }
        initial={session}
        onSave={saveSession}
        onCancel={closeActivity}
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
        {(page === 'TODAY' || page === 'PROGRESS') && (
          <LevelUpBanner
            settings={settings}
            sessions={sessions}
            onMove={(target) => updateSettings(moveTo(target, settings))}
            onStay={() =>
              updateSettings({
                ...settings,
                dismissed: unlockProgress(sessions, settings).triggers,
              })
            }
          />
        )}
        {page === 'TODAY' && (
          <TodayView
            settings={settings}
            sessions={sessions}
            onStart={() => {
              unlockAudio();
              setActivity({
                kind: 'workout',
                draft: newDraft(settings),
              });
            }}
            onQuickLog={() =>
              setActivity({
                kind: 'log',
                source: 'quick',
                session: emptySession(settings.position),
              })
            }
            onSelectLevel={selectLevel}
            onCardioMode={(cardioMode) => updateSettings({ ...settings, cardioMode })}
          />
        )}
        {page === 'PROGRESS' && (
          <ProgressView
            sessions={sessions}
            justSavedId={justSavedId}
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
