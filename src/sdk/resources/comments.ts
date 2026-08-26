import type { Api } from '../client';
import { unwrap } from '../client';
import type { Comment, CommentThread } from '../types';

export interface ThreadParams {
  /** Replies to this comment only. */
  commentId?: string;
  maxDepth?: number;
  offset?: number;
  limit?: number;
}

export function createCommentsResource(api: Api) {
  return {
    onDeviation: async (
      deviationId: string,
      { commentId, maxDepth = 0, offset = 0, limit = 20 }: ThreadParams = {},
      signal?: AbortSignal,
    ): Promise<CommentThread> =>
      unwrap(
        `/comments/deviation/${deviationId}`,
        await api.GET('/comments/deviation/{deviationid}', {
          params: {
            path: { deviationid: deviationId },
            query: { commentid: commentId, maxdepth: maxDepth, offset, limit, expand: 'comment.fulltext' },
          },
          signal,
        }),
      ),

    onProfile: async (
      username: string,
      { commentId, maxDepth = 0, offset = 0, limit = 20 }: ThreadParams = {},
      signal?: AbortSignal,
    ): Promise<CommentThread> =>
      unwrap(
        `/comments/profile/${username}`,
        await api.GET('/comments/profile/{username}', {
          params: { path: { username }, query: { commentid: commentId, maxdepth: maxDepth, offset, limit } },
          signal,
        }),
      ),

    onStatus: async (
      statusId: string,
      { commentId, maxDepth = 0, offset = 0, limit = 20 }: ThreadParams = {},
      signal?: AbortSignal,
    ): Promise<CommentThread> =>
      unwrap(
        `/comments/status/${statusId}`,
        await api.GET('/comments/status/{statusid}', {
          params: {
            path: { statusid: statusId },
            query: { commentid: commentId, maxdepth: maxDepth, offset, limit, expand: 'comment.fulltext' },
          },
          signal,
        }),
      ),

    /** A comment's siblings and the object they were posted on. */
    siblings: async (commentId: string, offset = 0, limit = 20, signal?: AbortSignal) =>
      unwrap(
        `/comments/${commentId}/siblings`,
        await api.GET('/comments/{commentid}/siblings', {
          params: { path: { commentid: commentId }, query: { ext_item: true, offset, limit, expand: 'comment.fulltext' } },
          signal,
        }),
      ),

    postOnProfile: async (username: string, body: string, replyTo?: string): Promise<Comment> =>
      unwrap(
        `/comments/post/profile/${username}`,
        await api.POST('/comments/post/profile/{username}', { params: { path: { username } }, body: { body, commentid: replyTo } }),
      ),

    postOnStatus: async (statusId: string, body: string, replyTo?: string): Promise<Comment> =>
      unwrap(
        `/comments/post/status/${statusId}`,
        await api.POST('/comments/post/status/{statusid}', {
          params: { path: { statusid: statusId } },
          body: { body, commentid: replyTo },
        }),
      ),

    postOnDeviation: async (deviationId: string, body: string, replyTo?: string): Promise<Comment> =>
      unwrap(
        `/comments/post/deviation/${deviationId}`,
        await api.POST('/comments/post/deviation/{deviationid}', {
          params: { path: { deviationid: deviationId } },
          body: { body, commentid: replyTo },
        }),
      ),
  };
}
