import { QueryClient } from '@tanstack/react-query';
import { env } from './env';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: env.queryStaleTimeMs,
      gcTime: 1000 * 60 * 60, // 1 hour
      retry: (failureCount, error) => {
        if (failureCount >= 2) return false;
        // Don't retry on 4xx status codes
        if (error && typeof error === 'object' && 'status' in error) {
          const status = (error as { status: number }).status;
          if (status >= 400 && status < 500) return false;
        }
        return true;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
