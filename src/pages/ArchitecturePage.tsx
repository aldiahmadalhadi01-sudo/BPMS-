import React from 'react';
import { FolderTreeViewer } from '../components/architecture/FolderTreeViewer';
import { GASStatusChecker } from '../components/architecture/GASStatusChecker';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Layers, CheckCircle } from 'lucide-react';

export const ArchitecturePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Layers className="h-6 w-6 text-blue-600" />
          <span>BPMS Architecture & Project Structure</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Complete structural tree inspector verifying all required folders and architectural files.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FolderTreeViewer />
        </div>

        <div className="space-y-6">
          <GASStatusChecker />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Architecture Rules Check</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>ES2022 Functional Components</strong> with React Hooks only</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>SOLID & Clean Architecture</strong> separation of concerns</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>Zero Business Logic</strong> — pure structural starter blueprint</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong>Decoupled REST API</strong> transport using Axios & GAS Web App</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
