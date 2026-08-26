import { OAUTH, type Scope } from './config';
import { ApiError, isApiErrorBody } from './errors';

export interface TokenSet {
  accessToken: string;
  refreshToken: string | undefined;
  /** Epoch milliseconds. */
  expiresAt: number;
  scope: string;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope?: string;
  status?: string;
}

export interface AuthorizeUrlParams {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scopes: Scope[];
  state: string;
}

/** OAuth 2.1 with PKCE for a public client; only `client_id` is needed. */
export function buildAuthorizeUrl({ clientId, redirectUri, codeChallenge, scopes, state }: AuthorizeUrlParams): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: scopes.join(' '),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return `${OAUTH.authorize}?${params.toString()}`;
}

export interface ExchangeCodeParams {
  clientId: string;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  fetch?: typeof fetch;
}

export async function exchangeCode({
  clientId,
  code,
  redirectUri,
  codeVerifier,
  fetch: fetchImpl = fetch,
}: ExchangeCodeParams): Promise<TokenSet> {
  return tokenRequest(fetchImpl, {
    grant_type: 'authorization_code',
    client_id: clientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });
}

export async function refreshTokens(clientId: string, refreshToken: string, fetchImpl: typeof fetch = fetch): Promise<TokenSet> {
  return tokenRequest(fetchImpl, { grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken });
}

export async function revokeTokens(token: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  await fetchImpl(OAUTH.revoke, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }).toString(),
  }).catch(() => undefined);
}

async function tokenRequest(fetchImpl: typeof fetch, form: Record<string, string>): Promise<TokenSet> {
  const response = await fetchImpl(OAUTH.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(form).toString(),
  });
  const body = (await response.json().catch(() => undefined)) as TokenResponse | undefined;
  if (!response.ok || !body || isApiErrorBody(body) || !body.access_token) {
    throw new ApiError('/oauth2/token', response.status, isApiErrorBody(body) ? body : undefined);
  }
  return toTokenSet(body);
}

export function toTokenSet(body: TokenResponse, now = Date.now()): TokenSet {
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: now + body.expires_in * 1000,
    scope: body.scope ?? '',
  };
}

/** True within a minute of expiry. */
export function isExpiring(tokens: TokenSet, now = Date.now(), skewMs = 60_000): boolean {
  return tokens.expiresAt - skewMs <= now;
}

const VERIFIER_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

/** RFC 7636 verifier from random bytes. */
export function verifierFromBytes(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes.slice(0, 64)) out += VERIFIER_ALPHABET[byte % VERIFIER_ALPHABET.length];
  return out;
}

export function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
