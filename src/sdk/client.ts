import createClient, { type Client, type Middleware } from 'openapi-fetch';

import { API_BASE, DA_MINOR_VERSION, DEFAULT_USER_AGENT } from './config';
import { ApiError, NotAuthenticatedError, isApiErrorBody, type ApiErrorBody } from './errors';
import type { paths } from './generated/deviantart-api';
import { isExpiring, refreshTokens, type TokenSet } from './oauth';
import { createBrowseResource } from './resources/browse';
import { createCollectionsResource } from './resources/collections';
import { createCommentsResource } from './resources/comments';
import { createDataResource } from './resources/data';
import { createDeviationsResource } from './resources/deviations';
import { createGalleryResource } from './resources/gallery';
import { createMessagesResource } from './resources/messages';
import { createPostingResource } from './resources/posting';
import { createStashResource } from './resources/stash';
import { createUsersResource } from './resources/users';
import type { TokenStore } from './token-store';

export type Api = Client<paths>;

export interface DeviantArtClientOptions {
  clientId: string;
  tokens: TokenStore;
  fetch?: typeof fetch;
  userAgent?: string;
  /** Called when a token refresh fails permanently. */
  onAuthLost?: () => void;
  /** Called when rate-limited, with the pause being applied. */
  onThrottled?: (pauseMs: number) => void;
}

export interface DeviantArtClient {
  api: Api;
  /** Returns a valid access token, refreshing when near expiry. */
  ensureAccessToken(): Promise<string>;
  signOut(): Promise<void>;
  browse: ReturnType<typeof createBrowseResource>;
  deviations: ReturnType<typeof createDeviationsResource>;
  gallery: ReturnType<typeof createGalleryResource>;
  collections: ReturnType<typeof createCollectionsResource>;
  comments: ReturnType<typeof createCommentsResource>;
  users: ReturnType<typeof createUsersResource>;
  messages: ReturnType<typeof createMessagesResource>;
  posting: ReturnType<typeof createPostingResource>;
  stash: ReturnType<typeof createStashResource>;
  data: ReturnType<typeof createDataResource>;
}

const SERVER_RETRY_STATUSES = new Set([500, 503]);
const MAX_RETRIES = 3;
/** Concurrent request cap; the API throttles per user. */
const MAX_CONCURRENT = 4;
/** Pause after a 429 unless Retry-After is present. */
const THROTTLE_PAUSE_MS = 6000;

/** Typed client over the public DeviantArt API with bearer auth, single-flight refresh, and 429/5xx backoff. */
export function createDeviantArtClient(options: DeviantArtClientOptions): DeviantArtClient {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  let refreshing: Promise<TokenSet> | undefined;

  async function refresh(current: TokenSet): Promise<TokenSet> {
    if (!refreshing) {
      refreshing = (async () => {
        if (!current.refreshToken) throw new NotAuthenticatedError();
        try {
          const next = await refreshTokens(options.clientId, current.refreshToken, fetchImpl);
          await options.tokens.set(next);
          return next;
        } catch (error) {
          if (error instanceof ApiError && error.status < 500) {
            await options.tokens.set(undefined);
            options.onAuthLost?.();
            throw new NotAuthenticatedError();
          }
          throw error;
        } finally {
          refreshing = undefined;
        }
      })();
    }
    return refreshing;
  }

  async function ensureAccessToken(force = false): Promise<string> {
    const current = await options.tokens.get();
    if (!current) throw new NotAuthenticatedError();
    if (!force && !isExpiring(current)) return current.accessToken;
    return (await refresh(current)).accessToken;
  }

  const pending = new Map<string, Request>();
  const limiter = createLimiter(MAX_CONCURRENT);
  let pausedUntil = 0;

  async function waitForTurn(): Promise<void> {
    const wait = pausedUntil - Date.now();
    if (wait > 0) await sleep(wait);
    await limiter.acquire();
  }

  function throttle(response: Response): number {
    const retryAfter = Number(response.headers.get('retry-after'));
    const pause = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : THROTTLE_PAUSE_MS;
    pausedUntil = Math.max(pausedUntil, Date.now() + pause);
    options.onThrottled?.(pause);
    return pause;
  }

  const auth: Middleware = {
    async onRequest({ request, id }) {
      await waitForTurn();
      const token = await ensureAccessToken();
      request.headers.set('Authorization', `Bearer ${token}`);
      request.headers.set('dA-minor-version', DA_MINOR_VERSION);
      request.headers.set('User-Agent', userAgent);
      request.headers.set('Accept', 'application/json');
      if (request.method !== 'GET') {
        // Multipart bodies keep FormData so the platform sets the boundary.
        if (request.headers.get('x-multipart')) {
          request.headers.delete('x-multipart');
          request.headers.delete('Content-Type');
        } else {
          request.headers.set('Content-Type', 'application/x-www-form-urlencoded');
        }
      }
      pending.set(id, request.clone());
      return request;
    },
    async onResponse({ response, id }) {
      limiter.release();
      const original = pending.get(id);
      pending.delete(id);
      if (!original) return undefined;

      let current = response;
      let replaced = false;
      if (current.status === 401) {
        const token = await ensureAccessToken(true);
        const retry = original.clone();
        retry.headers.set('Authorization', `Bearer ${token}`);
        current = await fetchImpl(retry);
        replaced = true;
      }
      if (current.status === 429) {
        await sleep(throttle(current));
        await limiter.acquire();
        try {
          current = await fetchImpl(original.clone());
        } finally {
          limiter.release();
        }
        replaced = true;
        if (current.status === 429) throttle(current);
      }
      for (let attempt = 1; SERVER_RETRY_STATUSES.has(current.status) && attempt <= MAX_RETRIES; attempt += 1) {
        await sleep(2 ** (attempt - 1) * 1000);
        current = await fetchImpl(original.clone());
        replaced = true;
      }
      if (!replaced) return undefined;
      // openapi-fetch requires a Response constructed in this realm.
      return new Response(await current.text(), { status: current.status, statusText: current.statusText, headers: current.headers });
    },
    onError({ id }) {
      limiter.release();
      pending.delete(id);
    },
  };

  const api = createClient<paths>({
    baseUrl: API_BASE,
    fetch: (request) => fetchImpl(request),
    querySerializer: serializeQuery,
    bodySerializer: serializeForm,
  });
  api.use(auth);

  return {
    api,
    ensureAccessToken: () => ensureAccessToken(false),
    signOut: async () => {
      await options.tokens.set(undefined);
    },
    browse: createBrowseResource(api),
    deviations: createDeviationsResource(api),
    gallery: createGalleryResource(api),
    collections: createCollectionsResource(api),
    comments: createCommentsResource(api),
    users: createUsersResource(api),
    messages: createMessagesResource(api),
    posting: createPostingResource(api),
    stash: createStashResource(api),
    data: createDataResource(api),
  };
}

/** Arrays serialise as `key[]=a&key[]=b`, booleans as `true`/`false`. */
function serializeQuery(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const item of value) params.append(`${key}[]`, String(item));
    } else {
      params.append(key, String(value));
    }
  }
  return params.toString();
}

function serializeForm(body: unknown): string {
  return typeof body === 'object' && body !== null ? serializeQuery(body as Record<string, unknown>) : '';
}

/** Unwraps an `openapi-fetch` result or throws `ApiError`. */
export function unwrap<T>(path: string, result: { data?: T; error?: unknown; response: Response }): T {
  if (result.data !== undefined && !isApiErrorBody(result.data)) return result.data;
  const body = isApiErrorBody(result.error) ? result.error : isApiErrorBody(result.data) ? (result.data as ApiErrorBody) : undefined;
  throw new ApiError(path, result.response.status, body);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createLimiter(max: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return {
    acquire: () =>
      new Promise<void>((resolve) => {
        if (active < max) {
          active += 1;
          resolve();
        } else {
          queue.push(() => {
            active += 1;
            resolve();
          });
        }
      }),
    release: () => {
      active = Math.max(0, active - 1);
      queue.shift()?.();
    },
  };
}
