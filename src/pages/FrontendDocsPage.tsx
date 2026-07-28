import React from 'react';
import { Code, Palette, Zap, Layers } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

export const FrontendDocsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Code className="h-6 w-6 text-blue-600" />
          <span>React 19 SPA Architecture</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Modern client-side Single Page Application leveraging React 19, Vite, Tailwind CSS v4, and TanStack Query.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-500" />
              <span>State & Data Layer Architecture</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>TanStack Query v5</span>
                <Badge variant="outline">Server State</Badge>
              </div>
              <p className="text-slate-500 mt-1">Manages API caching, stale-time invalidations, background refetching, and query retries.</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>Zustand Stores</span>
                <Badge variant="outline">Client State</Badge>
              </div>
              <p className="text-slate-500 mt-1">Lightweight reactive stores: <code>useAppStore</code> (sidebar, toast alerts) and <code>useThemeStore</code> (dark mode).</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between font-mono font-bold text-slate-800 dark:text-slate-200">
                <span>Axios & gasClient</span>
                <Badge variant="outline">HTTP Transport</Badge>
              </div>
              <p className="text-slate-500 mt-1">Typed API client handling CORS payload wrapping and timeout interceptors.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4 text-blue-500" />
              <span>Design System & Atomic Primitives</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              Built with Tailwind CSS v4 utility classes and shadcn/ui inspired primitive components:
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <Badge variant="default">Button</Badge>
              <Badge variant="secondary">Card</Badge>
              <Badge variant="outline">Badge</Badge>
              <Badge variant="success">Input</Badge>
              <Badge variant="warning">Dialog / Modal</Badge>
            </div>

            <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20 text-slate-700 dark:text-slate-300 mt-4">
              <div className="font-semibold text-blue-900 dark:text-blue-300 flex items-center gap-1.5 mb-1">
                <Zap className="h-3.5 w-3.5" />
                <span>Responsive & Accessible</span>
              </div>
              <p>Passes WCAG AA color contrast guidelines with mobile-first breakpoints and dark mode persistence.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
