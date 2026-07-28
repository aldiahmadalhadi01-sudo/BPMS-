/**
 * System Configuration Interfaces
 */

export interface AppEnvConfig {
  appName: string;
  appVersion: string;
  appEnv: 'development' | 'production' | 'test';
  gasApiUrl: string;
  gasApiKey: string;
  apiTimeoutMs: number;
  queryStaleTimeMs: number;
}

export interface TechStackItem {
  name: string;
  version: string;
  category: 'frontend' | 'backend' | 'database' | 'devops' | 'testing';
  role: string;
  docsUrl: string;
}
