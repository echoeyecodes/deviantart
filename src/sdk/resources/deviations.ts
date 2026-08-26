import type { Api } from '../client';
import { unwrap } from '../client';
import type { Deviation, DeviationContent, DeviationDownload, DeviationMetadata, OffsetPage, WhoFavedEntry } from '../types';
import type { LicenseOptions, MatureClassification, MatureLevel } from './stash';

export interface DeviationEdit {
  title?: string;
  tags?: string[];
  isMature?: boolean;
  matureLevel?: MatureLevel;
  matureClassification?: MatureClassification[];
  allowComments?: boolean;
  allowFreeDownload?: boolean;
  addWatermark?: boolean;
  galleryIds?: string[];
  license?: LicenseOptions;
  isAiGenerated?: boolean;
  noAi?: boolean;
}

export interface MetadataOptions {
  stats?: boolean;
  submission?: boolean;
  camera?: boolean;
  collection?: boolean;
  gallery?: boolean;
}

export function createDeviationsResource(api: Api) {
  return {
    get: async (deviationId: string, signal?: AbortSignal): Promise<Deviation> =>
      unwrap(
        `/deviation/${deviationId}`,
        await api.GET('/deviation/{deviationid}', {
          params: { path: { deviationid: deviationId }, query: { expand: 'user.watch,deviation.fulltext' } },
          signal,
        }),
      ),

    /** Metadata for up to 50 deviations; `stats` adds counts. */
    metadata: async (deviationIds: string[], options: MetadataOptions = {}, signal?: AbortSignal): Promise<DeviationMetadata[]> =>
      unwrap(
        '/deviation/metadata',
        await api.GET('/deviation/metadata', {
          params: {
            query: {
              deviationids: deviationIds,
              ext_stats: options.stats,
              ext_submission: options.submission,
              ext_camera: options.camera,
              ext_collection: options.collection,
              ext_gallery: options.gallery,
            },
          },
          signal,
        }),
      ).metadata,

    /** Rendered HTML for journals and literature. */
    content: async (deviationId: string, signal?: AbortSignal): Promise<DeviationContent> =>
      unwrap('/deviation/content', await api.GET('/deviation/content', { params: { query: { deviationid: deviationId } }, signal })),

    download: async (deviationId: string, signal?: AbortSignal): Promise<DeviationDownload> =>
      unwrap(
        `/deviation/download/${deviationId}`,
        await api.GET('/deviation/download/{deviationid}', { params: { path: { deviationid: deviationId } }, signal }),
      ),

    /** Edits the viewer's own artwork; omitted fields keep their value. */
    edit: async (deviationId: string, edit: DeviationEdit): Promise<{ url: string; deviationid: string }> =>
      unwrap(
        `/deviation/edit/${deviationId}`,
        await api.POST('/deviation/edit/{deviationid}', {
          params: { path: { deviationid: deviationId } },
          body: {
            title: edit.title,
            tags: edit.tags,
            is_mature: edit.isMature,
            mature_level: edit.matureLevel,
            mature_classification: edit.matureClassification,
            allow_comments: edit.allowComments,
            allow_free_download: edit.allowFreeDownload,
            add_watermark: edit.addWatermark,
            galleryids: edit.galleryIds,
            license_options: edit.license,
            is_ai_generated: edit.isAiGenerated,
            noai: edit.noAi,
          },
        }),
      ),

    whoFaved: async (deviationId: string, offset = 0, limit = 24, signal?: AbortSignal): Promise<OffsetPage<WhoFavedEntry>> => {
      const body = unwrap(
        '/deviation/whofaved',
        await api.GET('/deviation/whofaved', { params: { query: { deviationid: deviationId, offset, limit } }, signal }),
      );
      return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
    },
  };
}
