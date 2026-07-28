import React from 'react';
import { ExternalLink } from 'lucide-react';
import { TechStackItem } from '../../types/config';

interface TechStackBadgeProps {
  item: TechStackItem;
}

export const TechStackBadge: React.FC<TechStackBadgeProps> = ({ item }) => {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition-all hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
            {item.name}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {item.version}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
      </div>

      <a
        href={item.docsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        title={`View ${item.name} Documentation`}
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
};
