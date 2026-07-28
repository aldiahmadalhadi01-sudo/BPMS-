import React from 'react';
import { Server, Terminal, Lock, Zap, FileCode } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

export const BackendDocsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Server className="h-6 w-6 text-indigo-600" />
          <span>Google Apps Script REST Backend</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Serverless Web App API architecture hosted on Google Apps Script (V8 runtime).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileCode className="h-4 w-4 text-indigo-500" />
              <span>Backend Core Modules</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>Code.gs</span>
                <Badge variant="outline">Web App Router</Badge>
              </div>
              <p className="text-slate-500 mt-1">Handles doGet and doPost HTTP events, dispatches requests to route services.</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>SheetService.gs</span>
                <Badge variant="outline">Spreadsheet CRUD</Badge>
              </div>
              <p className="text-slate-500 mt-1">Wraps SpreadsheetApp API for batch row reading, headers parsing, and filtering.</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>LockService.gs</span>
                <Badge variant="outline">Concurrency Guard</Badge>
              </div>
              <p className="text-slate-500 mt-1">Applies LockService.getScriptLock() during write mutations to prevent race conditions.</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>CacheService.gs</span>
                <Badge variant="outline">Script RAM Cache</Badge>
              </div>
              <p className="text-slate-500 mt-1">Accelerates repetitive queries using CacheService.getScriptCache().</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Terminal className="h-4 w-4 text-indigo-500" />
              <span>Clasp CLI Deployment Workflow</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-2 font-mono">
              <div className="rounded-md bg-slate-900 p-3 text-slate-100">
                <span className="text-emerald-400"># 1. Install Google Clasp CLI</span><br />
                npm install -g @google/clasp<br /><br />
                <span className="text-emerald-400"># 2. Login to Google Account</span><br />
                clasp login<br /><br />
                <span className="text-emerald-400"># 3. Push backend files</span><br />
                cd backend &amp;&amp; clasp push --force
              </div>
            </div>

            <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20 text-slate-700 dark:text-slate-300">
              <div className="font-semibold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5 mb-1">
                <Zap className="h-3.5 w-3.5" />
                <span>Web App Deployment Settings</span>
              </div>
              <p>Execute as: <strong>Me (Your Account)</strong></p>
              <p>Who has access: <strong>Anyone</strong></p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
