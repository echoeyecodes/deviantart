import type { Api } from '../client';
import { unwrap } from '../client';

export type LegalDocument = 'tos' | 'privacy' | 'submission';

/** Site policies as text. */
export function createDataResource(api: Api) {
  return {
    document: async (kind: LegalDocument, signal?: AbortSignal): Promise<string> => {
      if (kind === 'tos') return unwrap('/data/tos', await api.GET('/data/tos', { signal })).text;
      if (kind === 'privacy') return unwrap('/data/privacy', await api.GET('/data/privacy', { signal })).text;
      return unwrap('/data/submission', await api.GET('/data/submission', { signal })).text;
    },
  };
}
