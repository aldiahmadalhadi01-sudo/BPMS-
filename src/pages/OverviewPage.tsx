import React from 'react';
import { Layers, Server, Database, Code, ShieldCheck, CheckCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button, buttonVariants } from '../components/ui/button';
import { APP_ROUTES, TECH_STACK } from '../config/constants';
import { TechStackBadge } from '../components/architecture/TechStackBadge';
import { ArchitectureDiagram } from '../components/architecture/ArchitectureDiagram';

export const OverviewPage: React.FC = () => {
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="relative z-10 max-w-3xl">
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 mb-3">
            BPMS Enterprise Architecture
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl text-white">
            Body & Paint Management System
          </h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base leading-relaxed">
            Production-ready enterprise starter kit built with React 19, Vite, Tailwind CSS, TanStack Query, Zustand, and Google Apps Script REST API over Google Sheets.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={APP_ROUTES.ARCHITECTURE}
              className={buttonVariants({ variant: 'default', className: 'bg-blue-600 hover:bg-blue-500 text-white font-semibold' })}
            >
              <span>Inspect Directory Tree</span>
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              to={APP_ROUTES.BACKEND_DOCS}
              className={buttonVariants({ variant: 'outline', className: 'border-slate-700 bg-slate-800 text-white hover:bg-slate-700' })}
            >
              <span>Backend Specification</span>
            </Link>
          </div>
        </div>
      </div>

      {/* System Status Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Frontend Engine
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  React 19 SPA
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Code className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Vite 6 & Tailwind 4 Ready</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Backend API
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Google Apps Script
                </p>
              </div>
              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <Server className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>REST Web App Blueprint</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Database Layer
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Google Sheets
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <Database className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Schema & Initial Seed</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Architecture Scope
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Pure Skeleton
                </p>
              </div>
              <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-purple-600 font-medium">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Zero Business Code / CRUD</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Architecture Diagram */}
      <ArchitectureDiagram />

      {/* Tech Stack Grid */}
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Enterprise Technology Stack
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected libraries and frameworks configured for high performance, maintainability, and clean separation of concerns.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TECH_STACK.map((item) => (
            <TechStackBadge key={item.name} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
};
