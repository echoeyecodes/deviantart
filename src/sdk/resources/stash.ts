import type { Api } from '../client';
import { unwrap } from '../client';

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export interface StashSubmitParams {
  file: UploadFile;
  title?: string;
  artistComments?: string;
  tags?: string[];
  isAiGenerated?: boolean;
  noAi?: boolean;
}

export type MatureLevel = 'strict' | 'moderate';
export type MatureClassification = 'nudity' | 'sexual' | 'gore' | 'language' | 'ideology';

export interface LicenseOptions {
  creative_commons?: boolean;
  commercial?: boolean;
  modify?: 'yes' | 'no' | 'share';
}

export interface StashPublishParams {
  itemId: number;
  isMature: boolean;
  matureLevel?: MatureLevel;
  matureClassification?: MatureClassification[];
  allowComments?: boolean;
  allowFreeDownload?: boolean;
  addWatermark?: boolean;
  galleryIds?: string[];
  tags?: string[];
  license?: LicenseOptions;
  isAiGenerated?: boolean;
  noAi?: boolean;
  feature?: boolean;
}

/** Sta.sh upload and publish. `file` is a React Native FormData part `{ uri, name, type }`. */
export function createStashResource(api: Api) {
  return {
    submit: async ({ file, title, artistComments, tags, isAiGenerated, noAi }: StashSubmitParams) => {
      const form = new FormData();
      form.append('file', file as unknown as Blob);
      if (title) form.append('title', title);
      if (artistComments) form.append('artist_comments', artistComments);
      for (const tag of tags ?? []) form.append('tags[]', tag);
      if (isAiGenerated !== undefined) form.append('is_ai_generated', String(isAiGenerated));
      if (noAi !== undefined) form.append('noai', String(noAi));
      return unwrap(
        '/stash/submit',
        await api.POST('/stash/submit', { body: form as never, bodySerializer: (body) => body as never, headers: { 'x-multipart': '1' } }),
      );
    },

    publish: async (params: StashPublishParams) =>
      unwrap(
        '/stash/publish',
        await api.POST('/stash/publish', {
          body: {
            itemid: params.itemId,
            is_mature: params.isMature,
            mature_level: params.matureLevel,
            mature_classification: params.matureClassification,
            allow_comments: params.allowComments,
            allow_free_download: params.allowFreeDownload,
            add_watermark: params.addWatermark,
            galleryids: params.galleryIds,
            tags: params.tags,
            license_options: params.license,
            is_ai_generated: params.isAiGenerated,
            noai: params.noAi,
            feature: params.feature,
          },
        }),
      ),
  };
}
