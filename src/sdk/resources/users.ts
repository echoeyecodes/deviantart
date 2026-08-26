import type { Api } from '../client';
import { unwrap } from '../client';
import { DEFAULT_PAGE_SIZE } from '../config';
import type { CursorPage, Deviation, FriendEntry, OffsetPage, User, UserProfile, WatcherEntry, WhoAmI } from '../types';
import type { UploadFile } from './stash';

export interface WatchSettings {
  friend: boolean;
  deviations: boolean;
  journals: boolean;
  forum_threads: boolean;
  critiques: boolean;
  scraps: boolean;
  activity: boolean;
  collections: boolean;
}

export const DEFAULT_WATCH: WatchSettings = {
  friend: true,
  deviations: true,
  journals: true,
  forum_threads: false,
  critiques: false,
  scraps: false,
  activity: true,
  collections: false,
};

export interface ProfileUpdate {
  userIsArtist?: boolean;
  /** 0 none, 1 student, 2 hobbyist, 3 professional. */
  artistLevel?: 0 | 1 | 2 | 3;
  /** See `ARTIST_SPECIALTIES`. */
  artistSpecialty?: number;
  countryId?: number;
  website?: string;
  websiteLabel?: string;
  tagline?: string;
  showBadges?: boolean;
}

export const ARTIST_LEVELS = ['None', 'Student', 'Hobbyist', 'Professional'] as const;
export const ARTIST_SPECIALTIES = [
  'None',
  'Artisan Crafts',
  'Design & Interfaces',
  'Digital Art',
  'Film & Animation',
  'Literature',
  'Photography',
  'Traditional Art',
  'Other',
  'Varied',
] as const;

function page<T>(body: { has_more: boolean; next_offset?: number | null; results: T[] }): OffsetPage<T> {
  return { items: body.results, hasMore: body.has_more, nextOffset: body.next_offset ?? undefined };
}

export function createUsersResource(api: Api) {
  return {
    whoAmI: async (signal?: AbortSignal): Promise<WhoAmI> =>
      unwrap(
        '/user/whoami',
        await api.GET('/user/whoami', { params: { query: { expand: 'user.details,user.geo,user.profile,user.stats' } }, signal }),
      ),

    /** Validates the stored token. */
    placebo: async (signal?: AbortSignal): Promise<boolean> =>
      unwrap('/placebo', await api.GET('/placebo', { signal })).status === 'success',

    profile: async (username: string, signal?: AbortSignal): Promise<UserProfile> =>
      unwrap(
        `/user/profile/${username}`,
        await api.GET('/user/profile/{username}', {
          params: { path: { username }, query: { ext_collections: true, ext_galleries: true, expand: 'user.details,user.geo,user.stats' } },
          signal,
        }),
      ),

    /** Journals and statuses. */
    posts: async (username: string, cursor?: string, signal?: AbortSignal): Promise<CursorPage<Deviation>> => {
      const body = unwrap(
        '/user/profile/posts',
        await api.GET('/user/profile/posts', {
          params: { query: { username, cursor, expand: 'deviation.fulltext,deviation.pinned,user.watch' } },
          signal,
        }),
      );
      return {
        items: body.results,
        hasMore: body.has_more,
        nextCursor: body.next_cursor ?? undefined,
        prevCursor: body.prev_cursor ?? undefined,
      };
    },

    watchers: async (username: string, offset = 0, limit = DEFAULT_PAGE_SIZE, signal?: AbortSignal): Promise<OffsetPage<WatcherEntry>> =>
      page(
        unwrap(
          `/user/watchers/${username}`,
          await api.GET('/user/watchers/{username}', { params: { path: { username }, query: { offset, limit } }, signal }),
        ),
      ),

    /** People the user watches. */
    friends: async (username: string, offset = 0, limit = DEFAULT_PAGE_SIZE, signal?: AbortSignal): Promise<OffsetPage<FriendEntry>> =>
      page(
        unwrap(
          `/user/friends/${username}`,
          await api.GET('/user/friends/{username}', {
            params: { path: { username }, query: { offset, limit, expand: 'user.details,user.profile,user.stats' } },
            signal,
          }),
        ),
      ),

    whoIs: async (usernames: string[], signal?: AbortSignal): Promise<User[]> =>
      unwrap('/user/whois', await api.POST('/user/whois', { body: { usernames }, signal })).results,

    isWatching: async (username: string, signal?: AbortSignal): Promise<boolean> =>
      unwrap(
        `/user/friends/watching/${username}`,
        await api.GET('/user/friends/watching/{username}', { params: { path: { username } }, signal }),
      ).watching,

    /** Also updates an existing watch's settings. */
    watch: async (username: string, settings: WatchSettings = DEFAULT_WATCH): Promise<boolean> =>
      unwrap(
        `/user/friends/watch/${username}`,
        await api.POST('/user/friends/watch/{username}', { params: { path: { username } }, body: { watch: settings } }),
      ).success,

    /** Looks a user up in the friends list for their watch settings. */
    watchSettings: async (viewer: string, username: string, signal?: AbortSignal): Promise<WatchSettings | undefined> => {
      const body = unwrap(
        '/user/friends/search',
        await api.GET('/user/friends/search', { params: { query: { username: viewer, query: username } }, signal }),
      );
      const match = body.results.find((user) => user.username.toLowerCase() === username.toLowerCase());
      if (!match) return undefined;
      const page = await api.GET('/user/friends/{username}', {
        params: { path: { username: viewer }, query: { offset: 0, limit: 50 } },
        signal,
      });
      return unwrap(`/user/friends/${viewer}`, page).results.find((entry) => entry.user.username.toLowerCase() === username.toLowerCase())
        ?.watch;
    },

    /** Searches watched users by username prefix. */
    friendsSearch: async (viewer: string, query: string, signal?: AbortSignal): Promise<User[]> =>
      unwrap('/user/friends/search', await api.GET('/user/friends/search', { params: { query: { username: viewer, query } }, signal }))
        .results,

    tiers: async (username: string, signal?: AbortSignal): Promise<Deviation[]> =>
      unwrap(`/user/tiers/${username}`, await api.GET('/user/tiers/{username}', { params: { path: { username } }, signal })).results,

    countries: async (signal?: AbortSignal): Promise<{ countryid: number; name: string }[]> =>
      unwrap('/data/countries', await api.GET('/data/countries', { signal })).results,

    updateProfile: async (update: ProfileUpdate): Promise<boolean> =>
      unwrap(
        '/user/profile/update',
        await api.POST('/user/profile/update', {
          body: {
            user_is_artist: update.userIsArtist,
            artist_level: update.artistLevel,
            artist_specialty: update.artistSpecialty as never,
            countryid: update.countryId as never,
            website: update.website,
            website_label: update.websiteLabel,
            tagline: update.tagline,
            show_badges: update.showBadges,
          },
        }),
      ).success,

    updateAvatar: async (file: UploadFile): Promise<string> => {
      const form = new FormData();
      form.append('file', file as unknown as Blob);
      return unwrap(
        '/user/profile/avatar/update',
        await api.POST('/user/profile/avatar/update', {
          body: form as never,
          bodySerializer: (body) => body as never,
          headers: { 'x-multipart': '1' },
        }),
      ).avatar;
    },

    unwatch: async (username: string): Promise<boolean> =>
      unwrap(`/user/friends/unwatch/${username}`, await api.GET('/user/friends/unwatch/{username}', { params: { path: { username } } }))
        .success,
  };
}
