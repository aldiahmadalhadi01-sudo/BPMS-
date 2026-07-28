import React from 'react';
import { ArrowRight, Server, Database, Smartphone, Shield, Zap, Lock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';

export const ArchitectureDiagram: React.FC = () => {
  return (
    <Card className="border-slate-200 shadow-xs dark:border-slate-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span>BPMS Decoupled System Topology</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Frontend Column */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-600 p-2.5 text-white">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Frontend SPA
                </h4>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Vercel CDN</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                <span>React 19 & React Router</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                <span>TanStack Query v5 Cache</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                <span>Zustand Global State</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                <span>Axios & Typed Client</span>
              </li>
            </ul>
          </div>

          {/* Backend Column */}
          <div className="relative rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-600 p-2.5 text-white">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Google Apps Script
                </h4>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  Serverless Web App API
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <Lock className="h-3 w-3 text-indigo-500" />
                <span>LockService Write Safety</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="h-3 w-3 text-indigo-500" />
                <span>CacheService Script RAM</span>
              </li>
              <li className="flex items-center gap-2">
                <Shield className="h-3 w-3 text-indigo-500" />
                <span>Auth & Error Middleware</span>
              </li>
              <li className="flex items-center gap-2">
                <ArrowRight className="h-3 w-3 text-indigo-500" />
                <span>Standardized JSON Response</span>
              </li>
            </ul>
          </div>

          {/* Database Column */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-600 p-2.5 text-white">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Google Sheets DB
                </h4>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  SpreadsheetApp Engine
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>_sys_metadata config</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>_sys_audit_logs trail</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Soft-delete support</span>
              </li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
