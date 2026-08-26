import { describe, expect, it } from 'vitest';

import { base64Url, buildAuthorizeUrl, isExpiring, toTokenSet, verifierFromBytes } from '../oauth';

describe('oauth helpers', () => {
  it('builds an OAuth 2.1 authorize URL with PKCE', () => {
    const url = new URL(
      buildAuthorizeUrl({
        clientId: '42',
        redirectUri: 'deviantart://oauth/callback',
        codeChallenge: 'abc',
        scopes: ['basic', 'browse'],
        state: 's1',
      }),
    );
    expect(url.origin + url.pathname).toBe('https://www.deviantart.com/oauth2/authorize');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('basic browse');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe('abc');
  });

  it('maps token responses and expiry skew', () => {
    const tokens = toTokenSet({ access_token: 'a', refresh_token: 'r', expires_in: 3600, token_type: 'Bearer', scope: 'basic' }, 1_000_000);
    expect(tokens.expiresAt).toBe(1_000_000 + 3_600_000);
    expect(isExpiring(tokens, 1_000_000)).toBe(false);
    expect(isExpiring(tokens, 1_000_000 + 3_600_000 - 30_000)).toBe(true);
  });

  it('produces spec-compliant verifiers and base64url', () => {
    const verifier = verifierFromBytes(new Uint8Array(64).map((_, index) => index * 7));
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]{43,128}$/);
    expect(base64Url(new Uint8Array([251, 255, 191]))).toBe('-_-_');
  });
});
