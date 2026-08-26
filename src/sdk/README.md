# DeviantArt SDK

A typed client for DeviantArt's public OAuth API (`https://www.deviantart.com/api/v1/oauth2`).
Request and response types come straight from DeviantArt's own OpenAPI documents, so the
compiler knows every parameter and field; the hand-written layer adds pagination
normalisation, image selection, and token handling.

## How it is built

- `generated/deviantart-api.d.ts` — every endpoint's OpenAPI fragment from
  `deviantart.readme.io` merged into one spec and run through `openapi-typescript`.
- `client.ts` — `openapi-fetch` over that spec. Middleware attaches the bearer token, refreshes
  it when it is about to expire (single-flight), retries once on 401 with a fresh token, and
  backs off exponentially on 429/500/503 as the Errors guide asks. Queries serialise arrays
  PHP-style (`deviationids[]=`) and POST bodies as `application/x-www-form-urlencoded`.
- `oauth.ts` — OAuth 2.1 Authorization Code with PKCE for a **public** client: authorize URL,
  code exchange, refresh, revoke. No client secret exists, so nothing sensitive ships in the app.
- `resources/*` — one module per API area returning `OffsetPage` / `CursorPage` shapes.
- `media.ts` — picks the smallest of `thumbs` / `preview` / `content` that covers a layout
  width at a pixel ratio, plus aspect ratio and video helpers.
- `editor.ts` — TipTap document types and parser for `text_content` bodies.

## Authentication

Register a **Public (OAuth 2.1)** application at https://www.deviantart.com/developers/register
and whitelist the app's redirect URI. Tokens last one hour; refresh tokens three months.

```ts
const client = createDeviantArtClient({ clientId, tokens: tokenStore });
const me = await client.users.whoAmI();
const feed = await client.browse.home();
const next = await client.browse.home({ offset: feed.nextOffset });
```

`tokens` is any `TokenStore` (`get`/`set` of a `TokenSet`); the app uses the keychain.

## Endpoints in use

| Resource | Endpoint | Scope |
| --- | --- | --- |
| `browse.home` | `GET /browse/home` (`q` searches) | browse |
| `browse.deviantsYouWatch` | `GET /browse/deviantsyouwatch` | browse |
| `browse.dailyDeviations` | `GET /browse/dailydeviations` | browse |
| `browse.tag` / `tagSuggestions` | `GET /browse/tags`, `/browse/tags/search` | browse |
| `browse.topic` / `topics` / `topTopics` | `GET /browse/topic`, `/browse/topics`, `/browse/toptopics` | browse |
| `browse.moreLikeThis` | `GET /browse/morelikethis/preview` | browse |
| `deviations.get` / `metadata` / `content` / `download` / `whoFaved` | `GET /deviation/*` | browse |
| `gallery.folders` / `all` / `folder` | `GET /gallery/*` | browse |
| `collections.folders` / `all` / `folder` | `GET /collections/*` | browse |
| `collections.fave` / `unfave` / `createFolder` | `POST /collections/*` | collection |
| `comments.onDeviation` / `onProfile` / `postOnDeviation` | `/comments/*` | browse, comment.post |
| `users.whoAmI` / `placebo` / `profile` / `posts` / `watchers` / `friends` / `whoIs` | `/user/*` | basic, browse, user |
| `users.watch` / `unwatch` / `isWatching` | `/user/friends/*` | user.manage |
| `messages.feed` / `feedback` / `feedbackStack` / `mentions` / `mentionsStack` / `delete` | `/messages/*` | message |
| `deviations.edit` | `POST /deviation/edit/{id}` | publish, stash |
| `posting.postStatus` / `createJournal` / `updateJournal` / `createLiterature` / `updateLiterature` | `/user/statuses/post`, `/deviation/journal/*`, `/deviation/literature/*` | user.manage |
| `stash.submit` / `publish` | `POST /stash/submit` (multipart), `POST /stash/publish` | stash, publish |
| `gallery.*Folder` / `copyDeviations` / `moveDeviations` / `removeDeviations` | `/gallery/folders/*` | gallery |
| `collections.*Folder` / `copyDeviations` / `moveDeviations` / `removeDeviations` | `/collections/folders/*` | collection |
| `users.updateProfile` / `updateAvatar` / `friendsSearch` / `tiers` / `countries` | `/user/profile/*`, `/user/friends/search`, `/user/tiers/*`, `/data/countries` | user.manage, browse |
| `data.document` | `/data/{tos,privacy,submission}` | browse |

## Verifying

`npm run da:login` runs the PKCE flow from the terminal (set `DA_REDIRECT_URI` to a whitelisted
https URL that forwards to port 8787) and stores tokens in `.env.local`; `npm run sdk:smoke` then
exercises every resource against the live API.
