import type { Api } from '../client';
import { unwrap } from '../client';
import type { CursorPage, FeedbackType, Message, OffsetPage } from '../types';

/** Notifications inbox. */
export function createMessagesResource(api: Api) {
  return {
    feed: async (
      { cursor, stack = true }: { cursor?: string; stack?: boolean } = {},
      signal?: AbortSignal,
    ): Promise<CursorPage<Message>> => {
      const body = unwrap('/messages/feed', await api.GET('/messages/feed', { params: { query: { cursor, stack } }, signal }));
      return { items: body.results, hasMore: body.has_more, nextCursor: body.cursor || undefined };
    },

    feedback: async (
      type: FeedbackType,
      { offset = 0, limit = 24, stack = true }: { offset?: number; limit?: number; stack?: boolean } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Message>> => {
      const body = unwrap(
        '/messages/feedback',
        await api.GET('/messages/feedback', { params: { query: { type, offset, limit, stack } }, signal }),
      );
      return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
    },

    feedbackStack: async (stackId: string, offset = 0, limit = 24, signal?: AbortSignal): Promise<OffsetPage<Message>> => {
      const body = unwrap(
        `/messages/feedback/${stackId}`,
        await api.GET('/messages/feedback/{stackid}', { params: { path: { stackid: stackId }, query: { offset, limit } }, signal }),
      );
      return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
    },

    mentions: async (
      { offset = 0, limit = 24, stack = true }: { offset?: number; limit?: number; stack?: boolean } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Message>> => {
      const body = unwrap(
        '/messages/mentions',
        await api.GET('/messages/mentions', { params: { query: { offset, limit, stack } }, signal }),
      );
      return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
    },

    mentionsStack: async (stackId: string, offset = 0, limit = 24, signal?: AbortSignal): Promise<OffsetPage<Message>> => {
      const body = unwrap(
        `/messages/mentions/${stackId}`,
        await api.GET('/messages/mentions/{stackid}', { params: { path: { stackid: stackId }, query: { offset, limit } }, signal }),
      );
      return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
    },

    delete: async ({ messageId, stackId }: { messageId?: string; stackId?: string }): Promise<boolean> =>
      unwrap('/messages/delete', await api.POST('/messages/delete', { body: { messageid: messageId, stackid: stackId } })).success,
  };
}
