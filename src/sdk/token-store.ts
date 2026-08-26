import type { TokenSet } from './oauth';

/** Token storage backing the client. */
export interface TokenStore {
  get(): TokenSet | undefined | Promise<TokenSet | undefined>;
  set(tokens: TokenSet | undefined): void | Promise<void>;
}

export function createMemoryTokenStore(initial?: TokenSet): TokenStore {
  let current = initial;
  return {
    get: () => current,
    set: (tokens) => {
      current = tokens;
    },
  };
}
