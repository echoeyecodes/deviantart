import { infiniteQueryOptions } from '@tanstack/react-query';

import { deviationKeys } from '@/features/deviations/query-keys';
import { api } from '@/features/session/api';

export function commentsQuery(deviationId: string) {
  return infiniteQueryOptions({
    queryKey: deviationKeys.comments(deviationId),
    queryFn: ({ pageParam, signal }) => api.comments.onDeviation(deviationId, { offset: pageParam, limit: 20 }, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.has_more && last.next_offset != null ? last.next_offset : undefined),
  });
}
