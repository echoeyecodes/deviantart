import type { Api } from '../client';
import { unwrap } from '../client';
import { DEFAULT_PAGE_SIZE } from '../config';
import type { CursorPage, Deviation, MoreLikeThis, OffsetPage, TagSuggestion, TopTopic, Topic } from '../types';

export interface OffsetParams {
  offset?: number;
  limit?: number;
}

export interface CursorParams {
  cursor?: string;
  limit?: number;
}

function offsetPage<T>(body: {
  has_more?: boolean | null;
  next_offset?: number | null;
  estimated_total?: number;
  results?: T[];
}): OffsetPage<T> {
  return {
    items: body.results ?? [],
    hasMore: Boolean(body.has_more),
    nextOffset: body.next_offset ?? undefined,
    estimatedTotal: body.estimated_total,
  };
}

function cursorPage<T>(body: {
  has_more?: boolean | null;
  next_cursor?: string | null;
  prev_cursor?: string | null;
  results?: T[];
}): CursorPage<T> {
  return {
    items: body.results ?? [],
    hasMore: Boolean(body.has_more),
    nextCursor: body.next_cursor ?? undefined,
    prevCursor: body.prev_cursor ?? undefined,
  };
}

export function createBrowseResource(api: Api) {
  return {
    /** Home feed; `q` searches deviations. */
    home: async (
      { offset = 0, limit = DEFAULT_PAGE_SIZE, q }: OffsetParams & { q?: string } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation>> =>
      offsetPage(unwrap('/browse/home', await api.GET('/browse/home', { params: { query: { offset, limit, q } }, signal }))),

    deviantsYouWatch: async (
      { offset = 0, limit = DEFAULT_PAGE_SIZE }: OffsetParams = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation>> =>
      offsetPage(
        unwrap('/browse/deviantsyouwatch', await api.GET('/browse/deviantsyouwatch', { params: { query: { offset, limit } }, signal })),
      ),

    /** Daily deviations for `date` (`YYYY-MM-DD`, default today). Not paginated. */
    dailyDeviations: async (date?: string, signal?: AbortSignal): Promise<Deviation[]> =>
      unwrap(
        '/browse/dailydeviations',
        await api.GET('/browse/dailydeviations', { params: { query: { date, expand: 'user.watch' } }, signal }),
      ).results,

    tag: async (
      tag: string,
      { offset = 0, limit = DEFAULT_PAGE_SIZE }: OffsetParams = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation>> =>
      offsetPage(unwrap('/browse/tags', await api.GET('/browse/tags', { params: { query: { tag, offset, limit } }, signal }))),

    tagSuggestions: async (tagName: string, signal?: AbortSignal): Promise<TagSuggestion[]> =>
      unwrap('/browse/tags/search', await api.GET('/browse/tags/search', { params: { query: { tag_name: tagName } }, signal })).results,

    topic: async (
      topic: string,
      { cursor, limit = DEFAULT_PAGE_SIZE }: CursorParams = {},
      signal?: AbortSignal,
    ): Promise<CursorPage<Deviation>> =>
      cursorPage(unwrap('/browse/topic', await api.GET('/browse/topic', { params: { query: { topic, cursor, limit } }, signal }))),

    /** Curated topics with example deviations. */
    topics: async (
      { cursor, limit = 10, deviationsPerTopic = 3 }: CursorParams & { deviationsPerTopic?: number } = {},
      signal?: AbortSignal,
    ): Promise<CursorPage<Topic>> =>
      cursorPage(
        unwrap(
          '/browse/topics',
          await api.GET('/browse/topics', { params: { query: { cursor, limit, num_deviations_per_topic: deviationsPerTopic } }, signal }),
        ),
      ),

    topTopics: async (signal?: AbortSignal): Promise<TopTopic[]> =>
      unwrap('/browse/toptopics', await api.GET('/browse/toptopics', { signal })).results,

    moreLikeThis: async (seed: string, signal?: AbortSignal): Promise<MoreLikeThis> =>
      unwrap(
        '/browse/morelikethis/preview',
        await api.GET('/browse/morelikethis/preview', { params: { query: { seed, expand: 'user.watch' } }, signal }),
      ),
  };
}
