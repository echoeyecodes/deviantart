import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';

import { ApiError } from '@/sdk/errors';

const CACHE_MAX_AGE = 7 * 24 * 60 * 60_000;

/** Queries stay fresh for five minutes and persist for a week; mutations queue while offline. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: CACHE_MAX_AGE,
      networkMode: 'offlineFirst',
      retry: (failureCount, error) => failureCount < 1 && !(error instanceof ApiError && (error.isRateLimited || error.status < 500)),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: { retry: 0, networkMode: 'offlineFirst' },
  },
});

/** Query cache persisted through expo-file-system. */
const cacheFile = () => new File(Paths.cache, 'query-cache.json');

const queryPersister = createAsyncStoragePersister({
  key: 'deviantart-query-cache',
  throttleTime: 2000,
  storage: {
    getItem: (key) => {
      try {
        const file = cacheFile();
        if (!file.exists) return null;
        const parsed = JSON.parse(file.textSync()) as Record<string, string>;
        return parsed[key] ?? null;
      } catch {
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        cacheFile().write(JSON.stringify({ [key]: value }));
      } catch {}
    },
    removeItem: () => {
      try {
        const file = cacheFile();
        if (file.exists) file.delete();
      } catch {}
    },
  },
});

export const persistOptions = { persister: queryPersister, maxAge: CACHE_MAX_AGE, buster: 'v1' };
