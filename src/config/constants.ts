import { TechStackItem } from '../types/config';

export const APP_ROUTES = {
  HOME: '/',
  ARCHITECTURE: '/architecture',
  BACKEND_DOCS: '/docs/backend',
  FRONTEND_DOCS: '/docs/frontend',
  DATABASE_DOCS: '/docs/database',
} as const;

export const TECH_STACK: TechStackItem[] = [
  { name: 'React', version: '19.0.1', category: 'frontend', role: 'UI Rendering Engine', docsUrl: 'https://react.dev' },
  { name: 'Vite', version: '6.2.3', category: 'frontend', role: 'Build Tool & Dev Server', docsUrl: 'https://vitejs.dev' },
  { name: 'React Router', version: '7.x', category: 'frontend', role: 'Client-side Router', docsUrl: 'https://reactrouter.com' },
  { name: 'Tailwind CSS', version: '4.1.x', category: 'frontend', role: 'Utility-first Styling', docsUrl: 'https://tailwindcss.com' },
  { name: 'TanStack Query', version: '5.x', category: 'frontend', role: 'Server State Management', docsUrl: 'https://tanstack.com/query' },
  { name: 'Zustand', version: '5.x', category: 'frontend', role: 'Global Store', docsUrl: 'https://zustand-demo.pmnd.rs' },
  { name: 'Google Apps Script', version: 'V8 ES2022', category: 'backend', role: 'Serverless REST API', docsUrl: 'https://developers.google.com/apps-script' },
  { name: 'Google Sheets', version: 'SpreadsheetApp', category: 'database', role: 'Tabular Data Engine', docsUrl: 'https://www.google.com/sheets/about/' },
  { name: 'Vercel / Cloud Run', version: 'Edge CDN', category: 'devops', role: 'Frontend Deployment', docsUrl: 'https://vercel.com' },
];
