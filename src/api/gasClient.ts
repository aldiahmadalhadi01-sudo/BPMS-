import { axiosInstance } from './axiosInstance';
import { env } from '../config/env';
import { ApiResponse, GasQueryParams, GasMutatePayload } from '../types/api';

/**
 * Typed API Client for Google Apps Script Web App REST API
 */
export const gasClient = {
  /**
   * Health check call to GAS Web App endpoint
   */
  async checkHealth(): Promise<ApiResponse<{ status: string; appName: string; version: string; spreadsheetId: string }>> {
    if (!env.gasApiUrl) {
      return {
        success: false,
        data: null,
        error: { code: 'NO_ENDPOINT', message: 'VITE_GAS_API_URL environment variable is not configured' },
        meta: { timestamp: new Date().toISOString(), version: env.appVersion },
      };
    }
    const response = await axiosInstance.get<ApiResponse<{ status: string; appName: string; version: string; spreadsheetId: string }>>(
      env.gasApiUrl,
      { params: { action: 'health' } }
    );
    return response.data;
  },

  /**
   * Generic Query execution against GAS endpoint
   */
  async query<T = unknown>(params: GasQueryParams): Promise<ApiResponse<T[]>> {
    if (!env.gasApiUrl) {
      throw new Error('VITE_GAS_API_URL environment variable is not set.');
    }
    const response = await axiosInstance.get<ApiResponse<T[]>>(env.gasApiUrl, {
      params,
    });
    return response.data;
  },

  /**
   * Generic Mutation execution against GAS endpoint
   */
  async mutate<T = unknown>(payload: GasMutatePayload<T>): Promise<ApiResponse<T>> {
    if (!env.gasApiUrl) {
      throw new Error('VITE_GAS_API_URL environment variable is not set.');
    }
    const response = await axiosInstance.post<ApiResponse<T>>(env.gasApiUrl, payload);
    return response.data;
  },
};
