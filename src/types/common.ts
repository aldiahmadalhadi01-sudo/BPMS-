/**
 * Common Architectural & UI Component Types
 */

export type ThemeMode = 'light' | 'dark' | 'system';

export interface SystemNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
}

export interface FolderTreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  description?: string;
  children?: FolderTreeNode[];
  status?: 'ready' | 'configured' | 'template';
}

export interface ArchitectureModule {
  id: string;
  name: string;
  layer: 'frontend' | 'backend' | 'database' | 'devops';
  status: 'Ready' | 'Configured' | 'Template';
  summary: string;
  keyFiles: string[];
}
