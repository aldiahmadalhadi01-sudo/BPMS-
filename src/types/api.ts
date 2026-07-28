/**
 * BPMS API Types & Interfaces
 */

export interface ApiResponseMeta {
  timestamp: string;
  version: string;
  executionTimeMs?: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  error: ApiErrorPayload | null;
  meta: ApiResponseMeta;
}

export interface GasQueryParams {
  action: string;
  sheet?: string;
  limit?: number;
  page?: number;
  filter?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface GasMutatePayload<T = unknown> {
  action: string;
  sheet: string;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  data: T;
  id?: string;
}
