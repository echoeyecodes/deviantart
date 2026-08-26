import { makeRedirectUri } from 'expo-auth-session';

import { APP_SCOPES, OAUTH } from '@/sdk/config';

/** Public OAuth client. Set `EXPO_PUBLIC_DA_REDIRECT_URI` when the registration uses a different redirect. */
export const oauthConfig = {
  clientId: process.env.EXPO_PUBLIC_DA_CLIENT_ID ?? '',
  redirectUri: process.env.EXPO_PUBLIC_DA_REDIRECT_URI || makeRedirectUri({ scheme: 'deviantart', path: 'oauth/callback' }),
  scopes: APP_SCOPES,
};

export const discovery = {
  authorizationEndpoint: OAUTH.authorize,
  tokenEndpoint: OAUTH.token,
  revocationEndpoint: OAUTH.revoke,
};
