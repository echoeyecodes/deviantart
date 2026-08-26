import type { Api } from '../client';
import { unwrap } from '../client';
import { DEFAULT_PAGE_SIZE } from '../config';
import type { Collection, Deviation, OffsetPage } from '../types';

function page<T>(body: { has_more: boolean; next_offset?: number | null; results: T[] }): OffsetPage<T> {
  return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
}

/** Favourites. `folderIds` targets specific collections; otherwise Featured. */
export function createCollectionsResource(api: Api) {
  return {
    folders: async (
      { username, offset = 0, limit = 50, preload = false }: { username?: string; offset?: number; limit?: number; preload?: boolean } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Collection>> =>
      page(
        unwrap(
          '/collections/folders',
          await api.GET('/collections/folders', {
            params: { query: { username, calculate_size: true, ext_preload: preload || undefined, offset, limit } },
            signal,
          }),
        ),
      ),

    all: async (
      { username, offset = 0, limit = DEFAULT_PAGE_SIZE }: { username?: string; offset?: number; limit?: number } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation>> =>
      page(unwrap('/collections/all', await api.GET('/collections/all', { params: { query: { username, offset, limit } }, signal }))),

    folder: async (
      folderId: string,
      { username, offset = 0, limit = DEFAULT_PAGE_SIZE }: { username?: string; offset?: number; limit?: number } = {},
      signal?: AbortSignal,
    ): Promise<OffsetPage<Deviation> & { name?: string }> => {
      const body = unwrap(
        `/collections/${folderId}`,
        await api.GET('/collections/{folderid}', { params: { path: { folderid: folderId }, query: { username, offset, limit } }, signal }),
      );
      return { ...page(body), name: body.name };
    },

    /** Resolves to the new favourite count. */
    fave: async (deviationId: string, folderIds?: string[]): Promise<number> =>
      unwrap('/collections/fave', await api.POST('/collections/fave', { body: { deviationid: deviationId, folderid: folderIds } }))
        .favourites,

    unfave: async (deviationId: string, folderIds?: string[]): Promise<number> =>
      unwrap('/collections/unfave', await api.POST('/collections/unfave', { body: { deviationid: deviationId, folderid: folderIds } }))
        .favourites,

    createFolder: async (name: string): Promise<{ folderid: string; name: string }> =>
      unwrap('/collections/folders/create', await api.POST('/collections/folders/create', { body: { folder: name } })),

    updateFolder: async (folderId: string, update: { name?: string; description?: string; coverDeviationId?: string }): Promise<boolean> =>
      unwrap(
        '/collections/folders/update',
        await api.POST('/collections/folders/update', {
          body: { folderid: folderId, name: update.name, description: update.description, cover_deviationid: update.coverDeviationId },
        }),
      ).success,

    removeFolder: async (folderId: string): Promise<boolean> =>
      unwrap(
        `/collections/folders/remove/${folderId}`,
        await api.GET('/collections/folders/remove/{folderid}', { params: { path: { folderid: folderId } } }),
      ).success,

    copyDeviations: async (targetFolderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/collections/folders/copy_deviations',
        await api.POST('/collections/folders/copy_deviations', { body: { target_folderid: targetFolderId, deviationids: deviationIds } }),
      ).success,

    moveDeviations: async (sourceFolderId: string, targetFolderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/collections/folders/move_deviations',
        await api.POST('/collections/folders/move_deviations', {
          body: { source_folderid: sourceFolderId, target_folderid: targetFolderId, deviationids: deviationIds },
        }),
      ).success,

    removeDeviations: async (folderId: string, deviationIds: string[]): Promise<boolean> =>
      unwrap(
        '/collections/folders/remove_deviations',
        await api.POST('/collections/folders/remove_deviations', { body: { folderid: folderId, deviationids: deviationIds } }),
      ).success,

    reorderFolder: async (folderId: string, position: number): Promise<boolean> =>
      unwrap(
        '/collections/folders/update_order',
        await api.POST('/collections/folders/update_order', { body: { folderid: folderId, position } }),
      ).success,
  };
}
