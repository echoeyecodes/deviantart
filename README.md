# DeviantArt for iOS and Android

A native DeviantArt client built with Expo SDK 57, written as a portfolio piece. It runs
against DeviantArt's public OAuth API through a typed SDK generated from their OpenAPI
documents (see `src/sdk/README.md`), signs in with OAuth 2.1 + PKCE in the system browser,
and mirrors deviantart.com's design system as a token set.

## Running it

```sh
npm install
npx expo run:ios      # or: npx expo run:android
```

A development build is required. Register a public OAuth 2.1 application on
https://www.deviantart.com/developers/register with the redirect URI
`deviantart://oauth/callback`, then put its id in `.env.local`:

```
EXPO_PUBLIC_DA_CLIENT_ID=your_client_id
DA_CLIENT_ID=your_client_id   # for the terminal scripts
```

```sh
npm run typecheck
npm run lint
npm run da:login      # PKCE login from the terminal; needs DA_REDIRECT_URI, an https URL forwarding to :8787
npm run sdk:smoke     # exercises every SDK resource against the live API
```

## Layout

```
src/
  sdk/          typed client for the DeviantArt web API; no React, no dependencies
  design/       tokens (palette, theme, type scale, spacing) and the base components
  lib/          formatting and the query client
  features/
    session/    keychain token store, OAuth PKCE sign-in, the shared API client
    navigation/ the drawer's sidebar
    deviations/ feed card, image resolution, fave + collection picker, actions sheet
    feed/       home pager (All / Watch / topics), daily deviations, tag and topic feeds
    deviation-detail/  deviation pager with description, tags, comments, related work
    lightbox/   full-screen viewer that pages through the source feed
    comments/   thread queries, rows, composer (deviations, profiles, statuses)
    create/     status, journal, literature, and artwork composers; edit your own deviations
    profile/    profile list with sticky tabs, folder management, actions
    settings/   edit profile, appearance, account & preferences (read-only with web links), legal
    search/     native search bar, tag autocomplete, explore masonry
    notifications/  feed / comments / replies / activity / mentions, stacks, swipe to delete
    users/      watch mutation and settings, watchers / watching / who-faved lists
  app/          expo-router routes; each file mounts a feature screen
```

Features own their queries, components, and mutations. Routes under `src/app` only map URL
params to feature screens. Components compose through context (`DeviationCard.Root` +
`.Header` / `.Media` / `.Actions`, `Button.Root` + `.Icon` / `.Label`) rather than passing
data down through props.

## Offline

The React Query cache persists to disk for a week and queries run offline-first, so every
screen already visited renders from cache without a network; expo-image keeps the pictures.
Connectivity comes from `expo-network` into React Query's online manager, mutations queue
until it returns, and a small banner says when the app is showing saved content.

## Performance notes

- Lists use FlashList; cards are memoised and read mutations (fave, watch) from a small
  side store keyed by id, so a fave re-renders one card instead of invalidating feed pages.
- Every image gets an explicit width and height before it loads. `pickRendition` chooses the
  smallest CDN rendition that covers the layout width at the device pixel ratio, so a feed
  never decodes more pixels than it displays.
- Press feedback runs on the UI thread through Reanimated shared values.
- Tabs are lazy and frozen when blurred; the detail screen paints from the cached feed item
  before its own request returns.

## Design system

Colours, theme roles (dark and light), the type scale, spacing, and radii were taken from
the site's stylesheet and live in `src/design/tokens`. Devious Sans, the site's typeface, is
only distributed as woff2 under DeviantArt's licence, so the app uses the platform face at the
same sizes and weights.
