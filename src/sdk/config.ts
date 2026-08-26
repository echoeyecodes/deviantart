export const DA_ORIGIN = 'https://www.deviantart.com';
export const API_BASE = `${DA_ORIGIN}/api/v1/oauth2`;

export const OAUTH = {
  authorize: `${DA_ORIGIN}/oauth2/authorize`,
  token: `${DA_ORIGIN}/oauth2/token`,
  revoke: `${DA_ORIGIN}/oauth2/revoke`,
} as const;

/** Pinned so response shapes stay stable. */
export const DA_MINOR_VERSION = '20240701';

export type Scope =
  | 'basic'
  | 'browse'
  | 'collection'
  | 'comment.manage'
  | 'comment.post'
  | 'feed'
  | 'gallery'
  | 'message'
  | 'note'
  | 'publish'
  | 'stash'
  | 'user'
  | 'user.manage';

/** Scopes the app requests. */
export const APP_SCOPES: Scope[] = ['basic', 'browse', 'collection', 'comment.post', 'feed', 'gallery', 'message', 'user', 'user.manage'];

export const DEFAULT_PAGE_SIZE = 24;
export const DEFAULT_USER_AGENT = 'DeviantArtMobile/1.0 (Expo; React Native)';
