import { create } from 'zustand';

import { NotAuthenticatedError } from '@/sdk/errors';
import { revokeTokens, type TokenSet } from '@/sdk/oauth';
import type { WhoAmI } from '@/sdk/types';

import { api, setAuthLostHandler } from './api';
import { loadCachedUser, loadTokens, storeCachedUser, tokenStore } from './token-store';

export type SessionStatus = 'booting' | 'anonymous' | 'authenticated';

export interface SessionState {
  status: SessionStatus;
  user: WhoAmI | undefined;
  hydrate(): Promise<void>;
  signIn(tokens: TokenSet): Promise<void>;
  signOut(): Promise<void>;
  refreshUser(): Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => {
  setAuthLostHandler(() => set({ status: 'anonymous', user: undefined }));

  return {
    status: 'booting',
    user: undefined,

    async hydrate() {
      const [tokens, cachedUser] = await Promise.all([loadTokens(), loadCachedUser<WhoAmI>()]);
      if (!tokens) {
        set({ status: 'anonymous' });
        return;
      }
      set({ status: 'authenticated', user: cachedUser });
      try {
        const user = await api.users.whoAmI();
        await storeCachedUser(user);
        set({ user });
      } catch (error) {
        if (error instanceof NotAuthenticatedError) {
          await storeCachedUser(undefined);
          set({ status: 'anonymous', user: undefined });
        }
      }
    },

    async signIn(tokens) {
      await tokenStore.set(tokens);
      const user = await api.users.whoAmI();
      await storeCachedUser(user);
      set({ status: 'authenticated', user });
    },

    async signOut() {
      const tokens = await tokenStore.get();
      if (tokens) await revokeTokens(tokens.refreshToken ?? tokens.accessToken);
      await tokenStore.set(undefined);
      await storeCachedUser(undefined);
      set({ status: 'anonymous', user: undefined });
    },

    async refreshUser() {
      const user = await api.users.whoAmI();
      await storeCachedUser(user);
      set({ user });
    },
  };
});
