import { useSessionStore } from './session-store';

export function useSessionStatus() {
  return useSessionStore((state) => state.status);
}

export function useCurrentUser() {
  return useSessionStore((state) => state.user);
}

/** Whether mature deviations render unblurred for this viewer. */
export function useShowsMature() {
  return useSessionStore((state) => state.user?.mature_content ?? false);
}
