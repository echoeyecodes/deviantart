import { queryOptions } from '@tanstack/react-query';

import { api } from '@/features/session/api';

export function tagSuggestionsQuery(input: string) {
  return queryOptions({
    queryKey: ['search', 'tags', input.toLowerCase()],
    queryFn: ({ signal }) => api.browse.tagSuggestions(input, signal),
    enabled: input.length >= 2,
    staleTime: 10 * 60_000,
  });
}
