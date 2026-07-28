import React from 'react';
import { env } from '../../config/env';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {env.appName}
          </span>{' '}
          v{env.appVersion} — Production Starter Kit
        </div>
        <div>
          Built with React 19, Tailwind CSS, TanStack Query & Google Apps Script REST
        </div>
      </div>
    </footer>
  );
};
