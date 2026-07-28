import React, { useState } from 'react';
import { Folder, FolderOpen, FileCode, ChevronRight, ChevronDown, CheckCircle2 } from 'lucide-react';
import { FolderTreeNode } from '../../types/common';
import { Badge } from '../ui/badge';

const PROJECT_FOLDER_TREE: FolderTreeNode = {
  name: 'bpms-v1',
  path: '/',
  type: 'directory',
  description: 'BPMS Enterprise Architecture Root',
  children: [
    {
      name: '.github',
      path: '/.github',
      type: 'directory',
      children: [
        {
          name: 'workflows',
          path: '/.github/workflows',
          type: 'directory',
          children: [
            { name: 'ci.yml', path: '/.github/workflows/ci.yml', type: 'file', status: 'ready', description: 'GitHub CI Pipeline' },
            { name: 'cd-vercel.yml', path: '/.github/workflows/cd-vercel.yml', type: 'file', status: 'ready', description: 'Vercel Deployment' },
            { name: 'gas-deploy.yml', path: '/.github/workflows/gas-deploy.yml', type: 'file', status: 'ready', description: 'Google Apps Script CD' },
          ],
        },
      ],
    },
    {
      name: 'docs',
      path: '/docs',
      type: 'directory',
      children: [
        { name: 'ARCHITECTURE.md', path: '/docs/ARCHITECTURE.md', type: 'file', status: 'ready', description: 'System Design Spec' },
        { name: 'DATABASE_SCHEMA.md', path: '/docs/DATABASE_SCHEMA.md', type: 'file', status: 'ready', description: 'Google Sheets DB Schema' },
        { name: 'API_SPECIFICATION.md', path: '/docs/API_SPECIFICATION.md', type: 'file', status: 'ready', description: 'REST API Specs' },
        { name: 'DEVOPS_GUIDE.md', path: '/docs/DEVOPS_GUIDE.md', type: 'file', status: 'ready', description: 'Deployment Guide' },
        { name: 'CODING_STANDARDS.md', path: '/docs/CODING_STANDARDS.md', type: 'file', status: 'ready', description: 'Coding Rules & Standards' },
      ],
    },
    {
      name: 'database',
      path: '/database',
      type: 'directory',
      children: [
        { name: 'google-sheets-schema.json', path: '/database/google-sheets-schema.json', type: 'file', status: 'ready', description: 'Database Schema Blueprint' },
        { name: 'initial-seed.js', path: '/database/initial-seed.js', type: 'file', status: 'ready', description: 'Spreadsheet Init Script' },
        { name: 'README.md', path: '/database/README.md', type: 'file', status: 'ready', description: 'Database Setup Guide' },
      ],
    },
    {
      name: 'backend',
      path: '/backend',
      type: 'directory',
      children: [
        {
          name: 'appscript',
          path: '/backend/appscript',
          type: 'directory',
          children: [
            { name: 'Code.gs', path: '/backend/appscript/Code.gs', type: 'file', status: 'ready', description: 'Web App Router' },
            { name: 'appsscript.json', path: '/backend/appscript/appsscript.json', type: 'file', status: 'ready', description: 'Manifest File' },
          ],
        },
        {
          name: 'services',
          path: '/backend/services',
          type: 'directory',
          children: [
            { name: 'SheetService.gs', path: '/backend/services/SheetService.gs', type: 'file', status: 'ready', description: 'Spreadsheet Helper' },
            { name: 'CacheService.gs', path: '/backend/services/CacheService.gs', type: 'file', status: 'ready', description: 'Script Cache Wrapper' },
            { name: 'LockService.gs', path: '/backend/services/LockService.gs', type: 'file', status: 'ready', description: 'Concurrency Lock Guard' },
            { name: 'ResponseService.gs', path: '/backend/services/ResponseService.gs', type: 'file', status: 'ready', description: 'JSON Responder' },
          ],
        },
        {
          name: 'middleware',
          path: '/backend/middleware',
          type: 'directory',
          children: [
            { name: 'AuthMiddleware.gs', path: '/backend/middleware/AuthMiddleware.gs', type: 'file', status: 'ready' },
            { name: 'ErrorHandler.gs', path: '/backend/middleware/ErrorHandler.gs', type: 'file', status: 'ready' },
          ],
        },
        {
          name: 'config',
          path: '/backend/config',
          type: 'directory',
          children: [
            { name: 'Config.gs', path: '/backend/config/Config.gs', type: 'file', status: 'ready' },
          ],
        },
      ],
    },
    {
      name: 'src',
      path: '/src',
      type: 'directory',
      children: [
        { name: 'api', path: '/src/api', type: 'directory' },
        { name: 'components', path: '/src/components', type: 'directory' },
        { name: 'config', path: '/src/config', type: 'directory' },
        { name: 'hooks', path: '/src/hooks', type: 'directory' },
        { name: 'layouts', path: '/src/layouts', type: 'directory' },
        { name: 'pages', path: '/src/pages', type: 'directory' },
        { name: 'store', path: '/src/store', type: 'directory' },
        { name: 'types', path: '/src/types', type: 'directory' },
        { name: 'utils', path: '/src/utils', type: 'directory' },
        { name: 'App.tsx', path: '/src/App.tsx', type: 'file', status: 'ready' },
        { name: 'main.tsx', path: '/src/main.tsx', type: 'file', status: 'ready' },
      ],
    },
    {
      name: 'prompts',
      path: '/prompts',
      type: 'directory',
      children: [
        { name: 'ARCHITECTURE_PROMPT.md', path: '/prompts/ARCHITECTURE_PROMPT.md', type: 'file', status: 'ready' },
        { name: 'FRONTEND_PROMPT.md', path: '/prompts/FRONTEND_PROMPT.md', type: 'file', status: 'ready' },
        { name: 'BACKEND_PROMPT.md', path: '/prompts/BACKEND_PROMPT.md', type: 'file', status: 'ready' },
      ],
    },
    {
      name: 'testing',
      path: '/testing',
      type: 'directory',
      children: [
        { name: 'unit/setup.ts', path: '/testing/unit/setup.ts', type: 'file', status: 'ready' },
        { name: 'e2e/example.spec.ts', path: '/testing/e2e/example.spec.ts', type: 'file', status: 'ready' },
      ],
    },
    {
      name: 'scripts',
      path: '/scripts',
      type: 'directory',
      children: [
        { name: 'setup-env.js', path: '/scripts/setup-env.js', type: 'file', status: 'ready' },
        { name: 'validate-structure.js', path: '/scripts/validate-structure.js', type: 'file', status: 'ready' },
        { name: 'deploy-gas.sh', path: '/scripts/deploy-gas.sh', type: 'file', status: 'ready' },
      ],
    },
  ],
};

const TreeNodeItem: React.FC<{ node: FolderTreeNode; level?: number }> = ({ node, level = 0 }) => {
  const [isOpen, setIsOpen] = useState(level < 2);
  const isDirectory = node.type === 'directory';

  return (
    <div className="select-none">
      <div
        onClick={() => isDirectory && setIsOpen(!isOpen)}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        className={`flex items-center gap-2 rounded-md py-1.5 px-2 text-sm transition-colors ${
          isDirectory ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-850'
        }`}
      >
        {isDirectory ? (
          <>
            {isOpen ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
            {isOpen ? <FolderOpen className="h-4 w-4 text-blue-500" /> : <Folder className="h-4 w-4 text-blue-500" />}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{node.name}</span>
          </>
        ) : (
          <>
            <span className="w-4" />
            <FileCode className="h-4 w-4 text-slate-400" />
            <span className="font-mono text-slate-700 dark:text-slate-300 text-xs">{node.name}</span>
          </>
        )}

        {node.description && (
          <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500 ml-2">
            — {node.description}
          </span>
        )}

        {node.status && (
          <Badge variant="success" className="ml-auto text-[10px] py-0 px-1.5 gap-1">
            <CheckCircle2 className="h-3 w-3" />
            <span>Ready</span>
          </Badge>
        )}
      </div>

      {isDirectory && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNodeItem key={child.path} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export const FolderTreeViewer: React.FC = () => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 font-sans shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
          BPMS Architecture File Inspector
        </h3>
        <Badge variant="outline" className="text-xs font-mono">
          bpms-v1 / complete skeleton
        </Badge>
      </div>

      <div className="max-h-[500px] overflow-y-auto pr-2">
        <TreeNodeItem node={PROJECT_FOLDER_TREE} />
      </div>
    </div>
  );
};
