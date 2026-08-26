import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

interface DeviationOverride {
  isFavourited?: boolean;
  favourites?: number;
  comments?: number;
}

interface OverridesState {
  deviations: Record<string, DeviationOverride>;
  users: Record<string, { isWatching: boolean }>;
  patchDeviation(id: string, patch: DeviationOverride): void;
  setWatching(username: string, isWatching: boolean): void;
}

/** Optimistic fave and watch state keyed by id, so cards update without rewriting cached feed pages. */
export const useOverridesStore = create<OverridesState>((set) => ({
  deviations: {},
  users: {},
  patchDeviation: (id, patch) => set((state) => ({ deviations: { ...state.deviations, [id]: { ...state.deviations[id], ...patch } } })),
  setWatching: (username, isWatching) => set((state) => ({ users: { ...state.users, [username.toLowerCase()]: { isWatching } } })),
}));

export function useDeviationOverride(id: string): DeviationOverride | undefined {
  return useOverridesStore(useShallow((state) => state.deviations[id]));
}

export function useWatchingOverride(username: string): boolean | undefined {
  return useOverridesStore((state) => state.users[username.toLowerCase()]?.isWatching);
}
