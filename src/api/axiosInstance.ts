import axios from 'axios';
import { env } from '../config/env';

/**
 * Pre-configured Axios instance with timeouts and interceptors
 */
export const axiosInstance = axios.create({
  timeout: env.apiTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  if (env.gasApiKey) {
    config.params = {
      ...config.params,
      apiKey: env.gasApiKey,
    };
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Response Interceptor Error:', error);
    return Promise.reject(error);
  }
);
