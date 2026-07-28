import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { apiService } from '../services/apiService';
import { ApiResponse } from '../types/api';

/**
 * Custom TanStack Query Hook wrapper for Google Apps Script Sheet Data
 */
export function useGASQuery<T>(
  sheetName: string,
  filters?: Record<string, unknown>,
  options?: Omit<UseQueryOptions<ApiResponse<T[]>, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery<ApiResponse<T[]>, Error>({
    queryKey: ['gas-sheet', sheetName, filters],
    queryFn: () => apiService.fetchCollection<T>(sheetName, filters),
    ...options,
  });
}
