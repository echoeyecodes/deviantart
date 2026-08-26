import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

import { APP_SCOPES } from '../src/sdk/config';
import { base64Url, buildAuthorizeUrl, exchangeCode, verifierFromBytes } from '../src/sdk/oauth';

/** Terminal PKCE login for the smoke test. Set DA_REDIRECT_URI to a public https URL that forwards to localhost:8787 and whitelist it on the app's registration page; tokens are written to `.env.local`. */
const clientId = process.env.DA_CLIENT_ID;
if (!clientId) throw new Error('Set DA_CLIENT_ID in .env.local');
const port = Number(process.env.DA_LOGIN_PORT ?? 8787);
const redirectUri = process.env.DA_REDIRECT_URI ?? `http://localhost:${port}/callback`;

const verifier = verifierFromBytes(randomBytes(64));
const challenge = base64Url(new Uint8Array(createHash('sha256').update(verifier).digest()));
const state = base64Url(randomBytes(12));

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', redirectUri);
  if (url.pathname !== '/callback') {
    response.writeHead(404).end();
    return;
  }
  const code = url.searchParams.get('code');
  if (url.searchParams.get('state') !== state || !code) {
    response.writeHead(400).end(`Authorization failed: ${url.searchParams.get('error_description') ?? 'state mismatch'}`);
    return;
  }
  try {
    const tokens = await exchangeCode({ clientId, code, redirectUri, codeVerifier: verifier });
    let env = '';
    try {
      env = readFileSync('.env.local', 'utf8');
    } catch {
      env = '';
    }
    const keep = env.split('\n').filter((line) => line && !/^DA_(ACCESS_TOKEN|REFRESH_TOKEN|EXPIRES_AT)=/.test(line));
    keep.push(
      `DA_ACCESS_TOKEN=${tokens.accessToken}`,
      `DA_REFRESH_TOKEN=${tokens.refreshToken ?? ''}`,
      `DA_EXPIRES_AT=${tokens.expiresAt}`,
    );
    writeFileSync('.env.local', `${keep.join('\n')}\n`);
    response.writeHead(200, { 'Content-Type': 'text/html' }).end('<h2>Signed in. You can close this tab.</h2>');
    console.log(`Tokens saved to .env.local (scope: ${tokens.scope})`);
  } catch (error) {
    response.writeHead(500).end(String(error));
    console.error(error);
  } finally {
    server.close();
  }
});

server.listen(port, () => {
  console.log('Open this URL in a browser where you are logged in to DeviantArt:\n');
  console.log(buildAuthorizeUrl({ clientId, redirectUri, codeChallenge: challenge, scopes: APP_SCOPES, state }));
  console.log(`\nWaiting for the redirect on ${redirectUri} …`);
});
