import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

import { useToast } from '@/design/toast/toast-host';
import { useOverridesStore, useWatchingOverride } from '@/features/deviations/overrides-store';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';

export interface WatchState {
  isWatching: boolean;
  /** False for the viewer's own profile. */
  canWatch: boolean;
  toggle(): void;
  isPending: boolean;
}

export function useWatch(username: string, initialIsWatching: boolean | undefined): WatchState {
  const me = useCurrentUser();
  const toast = useToast();
  const override = useWatchingOverride(username);
  const setWatching = useOverridesStore((state) => state.setWatching);
  const isWatching = override ?? initialIsWatching ?? false;

  const mutation = useMutation({
    mutationFn: (next: boolean) => (next ? api.users.watch(username) : api.users.unwatch(username)),
    onMutate: (next) => {
      setWatching(username, next);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    onSuccess: (_result, next) =>
      toast.show({ title: next ? `Now watching ${username}` : `Unwatched ${username}`, kind: 'success', icon: next ? 'check' : 'close' }),
    onError: (_error, next) => {
      setWatching(username, !next);
      toast.show({ title: `Couldn't ${next ? 'watch' : 'unwatch'} ${username}`, kind: 'error' });
    },
  });

  return {
    isWatching,
    canWatch: me?.username.toLowerCase() !== username.toLowerCase(),
    isPending: mutation.isPending,
    toggle: () => mutation.mutate(!isWatching),
  };
}
