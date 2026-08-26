import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext } from 'react';

import type { Deviation } from '@/sdk/types';

import type { FeedSource } from './deviation-queries';
import { deviationKeys } from './query-keys';

/** Provided by feeds so detail and lightbox can page through the same list. */
export const FeedSourceContext = createContext<FeedSource | undefined>(undefined);

export interface FeedPosition {
  source: FeedSource;
  index: number;
}

function feedParams(position: FeedPosition | undefined): Record<string, string> {
  if (!position) return {};
  return { kind: position.source.kind, param: position.source.param ?? '', index: String(position.index) };
}

export function parseFeedParams(params: { kind?: string; param?: string; index?: string }): FeedPosition | undefined {
  if (!params.kind || params.index === undefined) return undefined;
  return { source: { kind: params.kind as FeedSource['kind'], param: params.param || undefined }, index: Number(params.index) };
}

/** Seeds the query cache with the summary, then pushes the detail route. */
export function useOpenDeviation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const source = useContext(FeedSourceContext);
  return useCallback(
    (deviation: Deviation, index?: number) => {
      queryClient.setQueryData(deviationKeys.summary(deviation.deviationid), deviation);
      const position = source && index !== undefined ? { source, index } : undefined;
      router.push({ pathname: '/deviation/[id]', params: { id: deviation.deviationid, ...feedParams(position) } });
    },
    [queryClient, router, source],
  );
}

export function useOpenLightbox() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useCallback(
    (deviation: Deviation, position?: FeedPosition) => {
      queryClient.setQueryData(deviationKeys.summary(deviation.deviationid), deviation);
      router.push({ pathname: '/lightbox', params: { id: deviation.deviationid, ...feedParams(position) } });
    },
    [queryClient, router],
  );
}

export function useOpenProfile() {
  const router = useRouter();
  return useCallback((username: string) => router.push({ pathname: '/user/[username]', params: { username } }), [router]);
}
