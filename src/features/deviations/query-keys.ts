export const deviationKeys = {
  all: ['deviations'] as const,
  feed: (kind: string, param?: string) => [...deviationKeys.all, 'feed', kind, param ?? ''] as const,
  summary: (id: string) => [...deviationKeys.all, 'summary', id] as const,
  detail: (id: string) => [...deviationKeys.all, 'detail', id] as const,
  metadata: (id: string) => [...deviationKeys.all, 'metadata', id] as const,
  related: (id: string) => [...deviationKeys.all, 'related', id] as const,
  comments: (id: string) => [...deviationKeys.all, 'comments', id] as const,
  daily: (date?: string) => ['daily-deviations', date ?? 'today'] as const,
  topics: ['topics'] as const,
};
