import React from 'react';
import { Database, Table, Key, FileJson } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

export const DatabaseDocsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="h-6 w-6 text-emerald-600" />
          <span>Google Sheets Relational Database Engine</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Structured spreadsheet database architecture managed via JSON blueprints and setup scripts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Table className="h-4 w-4 text-emerald-500" />
              <span>Core Operational Sheets</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>_sys_metadata</span>
                <Badge variant="outline">System Config</Badge>
              </div>
              <p className="text-slate-500 mt-1">Key-value store for operational settings, schema versions, and cache TTL parameters.</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>_sys_audit_logs</span>
                <Badge variant="outline">Audit Trail</Badge>
              </div>
              <p className="text-slate-500 mt-1">Stores immutable action logs, timestamp, actor ID, entity sheet name, and JSON snapshots.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Key className="h-4 w-4 text-emerald-500" />
              <span>Database Schema Guidelines</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <p>1. <strong>Primary Keys:</strong> All business data rows must include an <code>id</code> column with UUID v4 values.</p>
            <p>2. <strong>Timestamps:</strong> ISO-8601 strings (<code>created_at</code>, <code>updated_at</code>).</p>
            <p>3. <strong>Soft Deletion:</strong> Use <code>is_deleted</code> boolean flags instead of dropping row rows.</p>
            <p>4. <strong>Header Styling:</strong> Row 1 is frozen with bold headers and subtle grey background fill.</p>

            <div className="mt-4 rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-100 flex items-center justify-between">
              <span>Blueprint file: database/google-sheets-schema.json</span>
              <FileJson className="h-4 w-4 text-emerald-400" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
