import React from 'react';
import { Menu, Moon, Sun, ShieldCheck, Database, Layers } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useThemeStore } from '../../store/useThemeStore';
import { env } from '../../config/env';

export const Header: React.FC = () => {
  const { toggleSidebar } = useAppStore();
  const { theme, setTheme } = useThemeStore();

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus:outline-hidden"
          aria-label="Toggle Navigation Sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-none text-slate-900 dark:text-slate-100 sm:text-lg">
              BPMS Architecture
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Body & Paint Management System
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 md:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>React 19 Architecture</span>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 sm:flex">
          <Database className="h-3.5 w-3.5 text-blue-500" />
          <span>{env.gasApiUrl ? 'GAS REST Ready' : 'GAS Template Mode'}</span>
        </div>

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 focus:outline-hidden"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
