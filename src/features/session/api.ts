import { createDeviantArtClient } from '@/sdk/client';

import { oauthConfig } from './oauth-config';
import { tokenStore } from './token-store';

let onAuthLost: (() => void) | undefined;
let onThrottled: ((pauseMs: number) => void) | undefined;

export const api = createDeviantArtClient({
  clientId: oauthConfig.clientId,
  tokens: tokenStore,
  onAuthLost: () => onAuthLost?.(),
  onThrottled: (pauseMs) => onThrottled?.(pauseMs),
});

/** Set by the session store to avoid a circular import. */
export function setAuthLostHandler(handler: () => void) {
  onAuthLost = handler;
}

export function setThrottledHandler(handler: (pauseMs: number) => void) {
  onThrottled = handler;
}
