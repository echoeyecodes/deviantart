import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { api } from '@/features/session/api';
import type { Deviation } from '@/sdk/types';

import { deviationKeys } from './query-keys';

export type FeedKind = 'home' | 'watch' | 'tag' | 'topic' | 'search' | 'gallery' | 'collections';

export interface FeedSource {
  kind: FeedKind;
  /** Tag, topic, query, or username depending on `kind`. */
  param?: string;
  /** Folder id for gallery and collections sources. */
  folderId?: string;
}

interface FeedPage {
  items: Deviation[];
  hasMore: boolean;
  next: string | number | undefined;
}

async function fetchFeedPage(source: FeedSource, next: string | number | undefined, signal: AbortSignal): Promise<FeedPage> {
  const offset = typeof next === 'number' ? next : 0;
  const cursor = typeof next === 'string' ? next : undefined;
  switch (source.kind) {
    case 'home': {
      const page = await api.browse.home({ offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
    case 'watch': {
      const page = await api.browse.deviantsYouWatch({ offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
    case 'tag': {
      const page = await api.browse.tag(source.param ?? '', { offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
    case 'topic': {
      const page = await api.browse.topic(source.param ?? '', { cursor }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextCursor };
    }
    case 'search': {
      const page = await api.browse.home({ offset, q: source.param }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
    case 'gallery': {
      const page = await api.gallery.all({ username: source.param, offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
    case 'collections': {
      const page = await api.collections.all({ username: source.param, offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    }
  }
}

export function feedQuery(source: FeedSource) {
  return infiniteQueryOptions({
    queryKey: deviationKeys.feed(source.kind, source.param),
    queryFn: ({ pageParam, signal }) => fetchFeedPage(source, pageParam, signal),
    initialPageParam: undefined as string | number | undefined,
    getNextPageParam: (last) => (last.hasMore ? last.next : undefined),
    enabled: !['tag', 'topic', 'search'].includes(source.kind) || Boolean(source.param),
  });
}

export function deviationQuery(deviationId: string) {
  return queryOptions({
    queryKey: deviationKeys.detail(deviationId),
    queryFn: ({ signal }) => api.deviations.get(deviationId, signal),
    staleTime: 5 * 60_000,
  });
}

export function deviationMetadataQuery(deviationId: string) {
  return queryOptions({
    queryKey: deviationKeys.metadata(deviationId),
    queryFn: async ({ signal }) => (await api.deviations.metadata([deviationId], { stats: true, submission: true }, signal))[0],
    staleTime: 5 * 60_000,
  });
}

export function moreLikeThisQuery(deviationId: string) {
  return queryOptions({
    queryKey: deviationKeys.related(deviationId),
    queryFn: ({ signal }) => api.browse.moreLikeThis(deviationId, signal),
    staleTime: 30 * 60_000,
  });
}

export function dailyDeviationsQuery(date?: string) {
  return queryOptions({
    queryKey: deviationKeys.daily(date),
    queryFn: ({ signal }) => api.browse.dailyDeviations(date, signal),
    staleTime: 60 * 60_000,
  });
}

export function topicsQuery() {
  return queryOptions({
    queryKey: deviationKeys.topics,
    queryFn: ({ signal }) => api.browse.topics({ limit: 10, deviationsPerTopic: 4 }, signal),
    staleTime: 6 * 60 * 60_000,
    gcTime: 24 * 60 * 60_000,
  });
}
