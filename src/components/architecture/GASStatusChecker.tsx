import React, { useState } from 'react';
import { Activity, Server, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { gasClient } from '../../api/gasClient';
import { env } from '../../config/env';
import { ApiResponse } from '../../types/api';
import { Button } from '../ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';

export const GASStatusChecker: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResponse<{ status: string; appName: string; version: string; spreadsheetId: string }> | null>(null);

  const handleTestConnection = async () => {
    setLoading(true);
    try {
      const res = await gasClient.checkHealth();
      setResult(res);
    } catch (err) {
      setResult({
        success: false,
        data: null,
        error: {
          code: 'FETCH_ERROR',
          message: err instanceof Error ? err.message : 'Failed to reach GAS Endpoint',
        },
        meta: { timestamp: new Date().toISOString(), version: env.appVersion },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-slate-200 dark:border-slate-800">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span>Google Apps Script REST API Status</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleTestConnection}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Test Endpoint</span>
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="text-slate-500 dark:text-slate-400">Target GAS URL:</div>
          <div className="truncate text-slate-800 dark:text-slate-200 font-semibold mt-1">
            {env.gasApiUrl || 'NOT_CONFIGURED (Set VITE_GAS_API_URL in .env)'}
          </div>
        </div>

        {result && (
          <div
            className={`rounded-xl border p-4 text-xs ${
              result.success
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {result.success ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              )}
              <span>{result.success ? 'Endpoint Reachable' : 'GAS Web App Status Notice'}</span>
            </div>

            <pre className="mt-2 overflow-x-auto rounded-md bg-white/60 p-2 font-mono text-[11px] dark:bg-black/30">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}

        {!result && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click &quot;Test Endpoint&quot; to perform a real-time health query against the configured Google Apps Script Web App REST API.
          </p>
        )}
      </CardContent>
    </Card>
  );
};
