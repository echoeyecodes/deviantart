import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { api } from '@/features/session/api';
import { hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

export type FolderKind = 'gallery' | 'collections';

export const ALL_FOLDER = 'all';

export const profileKeys = {
  all: ['profile'] as const,
  profile: (username: string) => [...profileKeys.all, username.toLowerCase()] as const,
  folders: (username: string, kind: FolderKind) => [...profileKeys.all, username.toLowerCase(), kind, 'folders'] as const,
  folder: (username: string, kind: FolderKind, folderId: string) => [...profileKeys.all, username.toLowerCase(), kind, folderId] as const,
  posts: (username: string) => [...profileKeys.all, username.toLowerCase(), 'posts'] as const,
};

export function profileQuery(username: string) {
  return queryOptions({
    queryKey: profileKeys.profile(username),
    queryFn: ({ signal }) => api.users.profile(username, signal),
    staleTime: 5 * 60_000,
  });
}

export interface FolderSummary {
  folderid: string;
  name: string;
  description?: string;
  size?: number;
  /** Preview deviations for covers. */
  previews: Deviation[];
}

export function foldersQuery(username: string, kind: FolderKind) {
  return queryOptions({
    queryKey: profileKeys.folders(username, kind),
    queryFn: async ({ signal }): Promise<FolderSummary[]> => {
      const page =
        kind === 'gallery'
          ? await api.gallery.folders({ username, preload: true }, signal)
          : await api.collections.folders({ username, preload: true }, signal);
      return page.items.map((folder) => ({
        folderid: String(folder.folderid),
        name: folder.name,
        description: folder.description,
        size: folder.size,
        previews: (folder.deviations ?? []).filter(hasImage),
      }));
    },
    staleTime: 5 * 60_000,
  });
}

export function folderContentsQuery(username: string, kind: FolderKind, folderId: string) {
  return infiniteQueryOptions({
    queryKey: profileKeys.folder(username, kind, folderId),
    queryFn: async ({ pageParam, signal }) => {
      const params = { username, offset: pageParam, limit: 24 };
      if (kind === 'gallery')
        return folderId === ALL_FOLDER ? api.gallery.all(params, signal) : api.gallery.folder(folderId, params, signal);
      return folderId === ALL_FOLDER ? api.collections.all(params, signal) : api.collections.folder(folderId, params, signal);
    },
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasMore ? last.nextOffset : undefined),
  });
}

export function profileCommentsQuery(username: string) {
  return infiniteQueryOptions({
    queryKey: [...profileKeys.profile(username), 'comments'] as const,
    queryFn: ({ pageParam, signal }) => api.comments.onProfile(username, { offset: pageParam, limit: 20 }, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.has_more && last.next_offset != null ? last.next_offset : undefined),
  });
}

export function tiersQuery(username: string) {
  return queryOptions({
    queryKey: [...profileKeys.profile(username), 'tiers'] as const,
    queryFn: ({ signal }) => api.users.tiers(username, signal),
    staleTime: 10 * 60_000,
  });
}

export function postsQuery(username: string) {
  return infiniteQueryOptions({
    queryKey: profileKeys.posts(username),
    queryFn: ({ pageParam, signal }) => api.users.posts(username, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.hasMore ? last.nextCursor : undefined),
  });
}
