import * as SecureStore from 'expo-secure-store';

import type { TokenSet } from '@/sdk/oauth';
import type { TokenStore } from '@/sdk/token-store';

const KEY = 'da.tokens';
const USER_KEY = 'da.user';

let cached: TokenSet | undefined;
let loaded = false;

/** Keychain-backed token store with an in-memory mirror. */
export const tokenStore: TokenStore = {
  get: async () => {
    if (!loaded) await loadTokens();
    return cached;
  },
  set: async (tokens) => {
    cached = tokens;
    loaded = true;
    if (tokens) await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
    else await SecureStore.deleteItemAsync(KEY);
  },
};

/** Last `whoami` result, for offline launches. */
export async function loadCachedUser<T>(): Promise<T | undefined> {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

export async function storeCachedUser(user: unknown): Promise<void> {
  try {
    if (user) await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    else await SecureStore.deleteItemAsync(USER_KEY);
  } catch {}
}

export async function loadTokens(): Promise<TokenSet | undefined> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    cached = raw ? (JSON.parse(raw) as TokenSet) : undefined;
  } catch {
    cached = undefined;
  }
  loaded = true;
  return cached;
}
