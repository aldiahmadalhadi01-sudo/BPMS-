import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderTree, Server, Code, Database, FileText } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { APP_ROUTES } from '../../config/constants';
import { cn } from '../../utils/cn';

export const Sidebar: React.FC = () => {
  const { isSidebarOpen } = useAppStore();

  const navItems = [
    { label: 'Overview', path: APP_ROUTES.HOME, icon: LayoutDashboard },
    { label: 'Architecture & Tree', path: APP_ROUTES.ARCHITECTURE, icon: FolderTree },
    { label: 'Backend (GAS API)', path: APP_ROUTES.BACKEND_DOCS, icon: Server },
    { label: 'Frontend (React 19)', path: APP_ROUTES.FRONTEND_DOCS, icon: Code },
    { label: 'Database (Google Sheets)', path: APP_ROUTES.DATABASE_DOCS, icon: Database },
  ];

  if (!isSidebarOpen) return null;

  return (
    <aside className="fixed inset-y-0 left-0 z-30 mt-16 flex w-64 flex-col border-r border-slate-200 bg-white p-4 transition-all dark:border-slate-800 dark:bg-slate-900 md:static md:mt-0">
      <div className="mb-4 px-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Architecture Navigation
        </h2>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <FileText className="h-4 w-4 text-blue-500" />
          <span>Starter Kit Status</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Production-Ready Skeleton. No business logic or CRUD included.
        </p>
      </div>
    </aside>
  );
};
