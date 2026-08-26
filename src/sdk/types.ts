import type { components, paths } from './generated/deviantart-api';

type Schemas = components['schemas'];

export type Deviation = Schemas['deviation'];
export type User = Schemas['user'];
export type Comment = Schemas['comment'];
export type Message = Schemas['message'];
export type Status = Schemas['status'];
export type EditorText = Schemas['editor_text'];
export type Gallery = Schemas['api_gallery'];
export type Collection = Schemas['api_collection'];
export type Gallection = Schemas['gallection'];
export type PremiumFolderData = Schemas['premium_folder_data'];
export type DeviationTier = Schemas['deviation_tier'];
export type ApiSession = Schemas['api_session'];
export type CoverDeviation = Schemas['api_module_cover_deviation'];

type JsonOf<T> = T extends { content: { 'application/json': infer C } } ? C : never;
export type ResponseOf<P extends keyof paths, M extends keyof paths[P]> = paths[P][M] extends { responses: { 200: infer R } }
  ? JsonOf<R>
  : never;
export type QueryOf<P extends keyof paths, M extends keyof paths[P]> = paths[P][M] extends { parameters: { query?: infer Q } }
  ? NonNullable<Q>
  : never;

export type DeviationImage = NonNullable<Deviation['preview']>;
export type DeviationVideo = NonNullable<Deviation['videos']>[number];
export type DailyDeviationInfo = NonNullable<Deviation['daily_deviation']>;

export type DeviationMetadata = ResponseOf<'/deviation/metadata', 'get'>['metadata'][number];
export type DeviationDownload = ResponseOf<'/deviation/download/{deviationid}', 'get'>;
export type DeviationContent = ResponseOf<'/deviation/content', 'get'>;
export type MoreLikeThis = ResponseOf<'/browse/morelikethis/preview', 'get'>;
export type Topic = ResponseOf<'/browse/topics', 'get'>['results'][number];
export type TopTopic = ResponseOf<'/browse/toptopics', 'get'>['results'][number];
export type TagSuggestion = ResponseOf<'/browse/tags/search', 'get'>['results'][number];
export type UserProfile = ResponseOf<'/user/profile/{username}', 'get'>;
export type WhoAmI = ResponseOf<'/user/whoami', 'get'>;
export type WatcherEntry = ResponseOf<'/user/watchers/{username}', 'get'>['results'][number];
export type FriendEntry = ResponseOf<'/user/friends/{username}', 'get'>['results'][number];
export type WhoFavedEntry = ResponseOf<'/deviation/whofaved', 'get'>['results'][number];
export type CommentThread = ResponseOf<'/comments/deviation/{deviationid}', 'get'>;
export type FeedbackType = NonNullable<QueryOf<'/messages/feedback', 'get'>['type']>;

export interface OffsetPage<T> {
  items: T[];
  hasMore: boolean;
  nextOffset: number | undefined;
  estimatedTotal?: number;
}

export interface CursorPage<T> {
  items: T[];
  hasMore: boolean;
  nextCursor: string | undefined;
  prevCursor?: string | undefined;
}

export type MatureLevel = NonNullable<DeviationMetadata['mature_level']>;
