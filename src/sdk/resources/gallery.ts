import type { Api } from '../client';
import { unwrap } from '../client';
import { DEFAULT_PAGE_SIZE } from '../config';
import type { Deviation, Gallery, OffsetPage } from '../types';

export interface FolderPageParams {
  username?: string;
  offset?: number;
  limit?: number;
  mode?: 'newest' | 'popular';
}

function page<T>(body: { has_more: boolean; next_offset?: number | null; results: T[] }): OffsetPage<T> {
  return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
}

export function createGalleryResource(api: Api) {
  return {
    /** Folders; omit `username` for the viewer. */
    /** `preload` includes a few deviations per folder. */
    folders: async (
      { username, offset = 0, limit = 50, preload = false }: { username?: string; offset?: number; limit?: number; preload?: boolean } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Gallery>> =>
      page(
        unwrap(
          '/gallery/folders',
          await api.GET('/gallery/folders', {
            params: { query: { username, calculate_size: true, ext_preload: preload || undefined, offset, limit } },
            signal,
          }),
        ),
      ),

    all: async (
      { username, offset = 0, limit = DEFAULT_PAGE_SIZE }: FolderPageParams = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation>> =>
      page(unwrap('/gallery/all', await api.GET('/gallery/all', { params: { query: { username, offset, limit } }, signal }))),

    folder: async (
      folderId: string,
      { username, offset = 0, limit = DEFAULT_PAGE_SIZE, mode }: FolderPageParams = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation> & { name?: string }> => {
      const body = unwrap(
        `/gallery/${folderId}`,
        await api.GET('/gallery/{folderid}', {
          params: { path: { folderid: folderId }, query: { username, offset, limit, mode } },
          signal,
        }),
      );
      return { ...page(body), name: body.name };
    },

    createFolder: async (
      name: string,
      options: { description?: string; parentFolderId?: string } = {},
    ): Promise<{ folderid: string; name: string }> =>
      unwrap(
        '/gallery/folders/create',
        await api.POST('/gallery/folders/create', {
          body: { folder: name, description: options.description, parent_folderid: options.parentFolderId },
        }),
      ),

    updateFolder: async (folderId: string, update: { name?: string; description?: string; coverDeviationId?: string }): Promise<boolean> =>
      unwrap(
        '/gallery/folders/update',
        await api.POST('/gallery/folders/update', {
          body: { folderid: folderId, name: update.name, description: update.description, cover_deviationid: update.coverDeviationId },
        }),
      ).success,

    removeFolder: async (folderId: string): Promise<boolean> =>
      unwrap(
        `/gallery/folders/remove/${folderId}`,
        await api.POST('/gallery/folders/remove/{folderid}', { params: { path: { folderid: folderId } } }),
      ).success,

    moveDeviations: async (sourceFolderId: string, targetFolderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/gallery/folders/move_deviations',
        await api.POST('/gallery/folders/move_deviations', {
          body: { source_folderid: sourceFolderId, target_folderid: targetFolderId, deviationids: deviationIds },
        }),
      ).success,

    copyDeviations: async (targetFolderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/gallery/folders/copy_deviations',
        await api.POST('/gallery/folders/copy_deviations', { body: { target_folderid: targetFolderId, deviationids: deviationIds } }),
      ).success,

    removeDeviations: async (folderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/gallery/folders/remove_deviations',
        await api.POST('/gallery/folders/remove_deviations', { body: { folderid: folderId, deviationids: deviationIds } }),
      ).success,

    reorderFolder: async (folderId: string, position: number): Promise<boolean> =>
      unwrap('/gallery/folders/update_order', await api.POST('/gallery/folders/update_order', { body: { folderid: folderId, position } }))
        .success,
  };
}
