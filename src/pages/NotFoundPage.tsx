import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { APP_ROUTES } from '../config/constants';
import { buttonVariants } from '../components/ui/button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center text-center p-6">
      <div className="rounded-full bg-slate-100 p-4 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <AlertCircle className="h-10 w-10" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">404 - Architectural Route Not Found</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        The requested path does not exist in the BPMS architecture route map.
      </p>
      <Link to={APP_ROUTES.HOME} className={buttonVariants({ variant: 'default', className: 'mt-6 gap-2' })}>
        <ArrowLeft className="h-4 w-4" />
        <span>Return to Overview</span>
      </Link>
    </div>
  );
};
