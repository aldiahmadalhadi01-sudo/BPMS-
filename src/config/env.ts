import { AppEnvConfig } from '../types/config';

/**
 * Validated Environment Variables Accessor
 */
export const env: AppEnvConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'BPMS (Body & Paint Management System)',
  appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
  appEnv: (import.meta.env.VITE_APP_ENV as AppEnvConfig['appEnv']) || 'development',
  gasApiUrl: import.meta.env.VITE_GAS_API_URL || '',
  gasApiKey: import.meta.env.VITE_GAS_API_KEY || '',
  apiTimeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS) || 15000,
  queryStaleTimeMs: Number(import.meta.env.VITE_QUERY_STALE_TIME_MS) || 300000,
};
