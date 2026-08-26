import type { Api } from '../client';
import { unwrap } from '../client';
import type { LicenseOptions, MatureLevel } from './stash';

export interface JournalParams {
  title: string;
  body?: string;
  tags?: string[];
  isMature: boolean;
  allowComments?: boolean;
  coverImageDeviationId?: string;
  license?: LicenseOptions;
}

export interface LiteratureParams extends JournalParams {
  description?: string;
  galleryIds?: string[];
  matureLevel?: MatureLevel;
}

/** Statuses, journals, and literature. Bodies are HTML. */
export function createPostingResource(api: Api) {
  return {
    postStatus: async (body: string, options: { parentId?: string; stashId?: string } = {}): Promise<string> =>
      unwrap(
        '/user/statuses/post',
        await api.POST('/user/statuses/post', { body: { body, parentid: options.parentId, stashid: options.stashId } }),
      ).statusid,

    createJournal: async (params: JournalParams): Promise<string> =>
      unwrap(
        '/deviation/journal/create',
        await api.POST('/deviation/journal/create', {
          body: {
            title: params.title,
            body: params.body,
            tags: params.tags,
            is_mature: params.isMature,
            allow_comments: params.allowComments,
            cover_image_deviation_id: params.coverImageDeviationId,
            license_options: params.license,
          },
        }),
      ).deviationid,

    updateJournal: async (deviationId: string, params: Omit<JournalParams, 'body'>): Promise<string> =>
      unwrap(
        `/deviation/journal/update/${deviationId}`,
        await api.POST('/deviation/journal/update/{deviationid}', {
          params: { path: { deviationid: deviationId } },
          body: {
            title: params.title,
            tags: params.tags,
            is_mature: params.isMature,
            allow_comments: params.allowComments,
            cover_image_deviation_id: params.coverImageDeviationId,
            license_options: params.license,
          },
        }),
      ).deviationid,

    updateLiterature: async (deviationId: string, params: Omit<LiteratureParams, 'body' | 'description'>): Promise<string> =>
      unwrap(
        `/deviation/literature/update/${deviationId}`,
        await api.POST('/deviation/literature/update/{deviationid}', {
          params: { path: { deviationid: deviationId } },
          body: {
            title: params.title,
            tags: params.tags,
            galleryids: params.galleryIds,
            is_mature: params.isMature,
            mature_level: params.matureLevel,
            allow_comments: params.allowComments,
            license_options: params.license,
          },
        }),
      ).deviationid,

    createLiterature: async (params: LiteratureParams): Promise<string> =>
      unwrap(
        '/deviation/literature/create',
        await api.POST('/deviation/literature/create', {
          body: {
            title: params.title,
            body: params.body,
            description: params.description,
            tags: params.tags,
            galleryids: params.galleryIds,
            is_mature: params.isMature,
            mature_level: params.matureLevel,
            allow_comments: params.allowComments,
            license_options: params.license,
          },
        }),
      ).deviationid,
  };
}
