import { gasClient } from '../api/gasClient';
import { GasQueryParams, GasMutatePayload } from '../types/api';

/**
 * Service Layer Abstraction over API Transport
 */
export const apiService = {
  getHealth: () => gasClient.checkHealth(),
  fetchCollection: <T>(sheetName: string, filters?: Record<string, unknown>) => {
    const params: GasQueryParams = {
      action: 'query',
      sheet: sheetName,
      filter: filters,
    };
    return gasClient.query<T>(params);
  },
  createEntity: <T>(sheetName: string, data: T) => {
    const payload: GasMutatePayload<T> = {
      action: 'mutate',
      sheet: sheetName,
      operation: 'CREATE',
      data,
    };
    return gasClient.mutate<T>(payload);
  },
};
