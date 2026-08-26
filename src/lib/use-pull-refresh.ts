import { useCallback, useState } from 'react';

/** Refresh state that only reflects the user's pull, not background refetches. */
export function usePullRefresh(refetch: () => Promise<unknown> | void) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);
  return { refreshing, onRefresh };
}
