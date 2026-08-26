import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { useToast } from '@/design/toast/toast-host';
import { api } from '@/features/session/api';
import type { Deviation } from '@/sdk/types';

import { useDeviationOverride, useOverridesStore } from './overrides-store';

export interface FaveState {
  isFavourited: boolean;
  favourites: number;
  toggle(): void;
  isPending: boolean;
}

/** Optimistic favourite toggle. */
export function useFave(deviation: Pick<Deviation, 'deviationid' | 'is_favourited' | 'stats'>): FaveState {
  const override = useDeviationOverride(deviation.deviationid);
  const patch = useOverridesStore((state) => state.patchDeviation);
  const toast = useToast();
  const isFavourited = override?.isFavourited ?? Boolean(deviation.is_favourited);
  const favourites = override?.favourites ?? deviation.stats?.favourites ?? 0;

  const mutation = useMutation({
    mutationFn: (next: boolean) => (next ? api.collections.fave(deviation.deviationid) : api.collections.unfave(deviation.deviationid)),
    onMutate: (next) => {
      patch(deviation.deviationid, { isFavourited: next, favourites: Math.max(0, favourites + (next ? 1 : -1)) });
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    onSuccess: (count, next) => patch(deviation.deviationid, { isFavourited: next, favourites: count }),
    onError: (_error, next) => {
      patch(deviation.deviationid, { isFavourited: !next, favourites });
      toast.show({ title: "Couldn't update favourite", kind: 'error' });
    },
  });

  return { isFavourited, favourites, isPending: mutation.isPending, toggle: () => mutation.mutate(!isFavourited) };
}
