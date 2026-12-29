import React, { useState } from 'react';
import { BookOpen, Settings, Timer, TrendingUp } from 'lucide-react';
import { PlaceholderView } from './views/PlaceholderView';
import { SettingsView } from './views/SettingsView';

const PAGES = [
  { id: 'TODAY', label: 'Today', icon: Timer },
  { id: 'PROGRESS', label: 'Progress', icon: TrendingUp },
  { id: 'GUIDE', label: 'Guide', icon: BookOpen },
  { id: 'SETTINGS', label: 'Settings', icon: Settings },
] as const;

type PageId = (typeof PAGES)[number]['id'];

export const App: React.FC = () => {
  const [page, setPage] = useState<PageId>('TODAY');

  return (
    <div className="min-h-screen pb-24">
      <header className="border-b border-navy-800 bg-navy-900">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <img src="./icon.svg" alt="" className="h-9 w-9 rounded-lg" />
          <h1 className="text-lg font-extrabold tracking-tight">
            5<span className="text-orange-500">BX</span>
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-5">
        {page === 'TODAY' && (
          <PlaceholderView
            title="Today"
            description="Your daily session: the exercises, targets and timer."
          />
        )}
        {page === 'PROGRESS' && (
          <PlaceholderView
            title="Progress"
            description="Past sessions and how you are moving through the plan."
          />
        )}
        {page === 'GUIDE' && (
          <PlaceholderView
            title="Guide"
            description="How to do each exercise and how the plan works."
          />
        )}
        {page === 'SETTINGS' && <SettingsView />}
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
                page === id
                  ? 'bg-orange-500 text-navy-950'
                  : 'text-navy-200 hover:bg-navy-800'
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
