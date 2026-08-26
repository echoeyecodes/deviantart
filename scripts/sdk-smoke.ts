import { createDeviantArtClient } from '../src/sdk/client';
import { pickImage } from '../src/sdk/media';
import { createMemoryTokenStore } from '../src/sdk/token-store';

const clientId = process.env.DA_CLIENT_ID;
const accessToken = process.env.DA_ACCESS_TOKEN;
if (!clientId || !accessToken) throw new Error('Run `npm run da:login` first (needs DA_CLIENT_ID in .env.local)');

const tokens = createMemoryTokenStore({
  accessToken,
  refreshToken: process.env.DA_REFRESH_TOKEN || undefined,
  expiresAt: Number(process.env.DA_EXPIRES_AT ?? 0),
  scope: '',
});
const client = createDeviantArtClient({ clientId, tokens });

async function step<T>(label: string, run: () => Promise<T>, show: (value: T) => unknown): Promise<T> {
  const started = Date.now();
  const value = await run();
  console.log(`${label.padEnd(30)} ${String(Date.now() - started).padStart(5)}ms`, show(value));
  return value;
}

async function main() {
  const me = await step(
    'users.whoAmI',
    () => client.users.whoAmI(),
    (u) => `${u.username} (${u.userid})`,
  );
  await step(
    'users.placebo',
    () => client.users.placebo(),
    (ok) => ok,
  );

  const home = await step(
    'browse.home',
    () => client.browse.home(),
    (p) => `${p.items.length} items, next=${p.nextOffset}`,
  );
  await step(
    'browse.home page 2',
    () => client.browse.home({ offset: home.nextOffset }),
    (p) => `${p.items.length} items`,
  );
  await step(
    'browse.home q=',
    () => client.browse.home({ q: 'god of war' }),
    (p) => `${p.items.length} items`,
  );
  await step(
    'browse.deviantsYouWatch',
    () => client.browse.deviantsYouWatch(),
    (p) => `${p.items.length} items`,
  );
  await step(
    'browse.dailyDeviations',
    () => client.browse.dailyDeviations(),
    (items) => `${items.length} items`,
  );
  await step(
    'browse.tag',
    () => client.browse.tag('cyberpunk'),
    (p) => `${p.items.length} items`,
  );
  await step(
    'browse.tagSuggestions',
    () => client.browse.tagSuggestions('cyber'),
    (items) => items.slice(0, 4).map((t) => t.tag_name),
  );
  const topics = await step(
    'browse.topics',
    () => client.browse.topics(),
    (p) => p.items.slice(0, 5).map((t) => `${t.name}(${t.canonical_name})`),
  );
  await step(
    'browse.topTopics',
    () => client.browse.topTopics(),
    (items) => items.length,
  );
  if (topics.items[0])
    await step(
      'browse.topic',
      () => client.browse.topic(topics.items[0].canonical_name),
      (p) => `${p.items.length} items next=${p.nextCursor?.slice(0, 10)}`,
    );

  const first = home.items.find((d) => d.preview) ?? home.items[0];
  const picked = pickImage(first, 390, 3);
  console.log(`  picked ${picked?.width}x${picked?.height} ${picked?.src.slice(0, 80)}…`);

  const deviation = await step(
    'deviations.get',
    () => client.deviations.get(first.deviationid),
    (d) => `${d.title} by ${d.author?.username}`,
  );
  await step(
    'deviations.metadata',
    () => client.deviations.metadata([first.deviationid], { stats: true, submission: true }),
    (m) => `tags=${m[0]?.tags.length} views=${m[0]?.stats?.views}`,
  );
  await step(
    'browse.moreLikeThis',
    () => client.browse.moreLikeThis(first.deviationid),
    (m) => `${m.more_from_artist.length} artist / ${m.more_from_da.length} da`,
  );
  await step(
    'comments.onDeviation',
    () => client.comments.onDeviation(first.deviationid, { limit: 5 }),
    (t) => `${t.thread.length}/${t.total}`,
  );
  await step(
    'deviations.whoFaved',
    () => client.deviations.whoFaved(first.deviationid, 0, 3),
    (p) => p.items.map((e) => e.user.username),
  );

  const username = deviation.author?.username ?? me.username;
  await step(
    'users.profile',
    () => client.users.profile(username),
    (p) => `${p.user.username} deviations=${p.stats.user_deviations} galleries=${p.galleries?.length}`,
  );
  const folders = await step(
    'gallery.folders',
    () => client.gallery.folders({ username }),
    (p) => p.items.slice(0, 4).map((f) => `${f.name}(${f.size})`),
  );
  await step(
    'gallery.all',
    () => client.gallery.all({ username, limit: 6 }),
    (p) => `${p.items.length} items`,
  );
  if (folders.items[0])
    await step(
      'gallery.folder',
      () => client.gallery.folder(folders.items[0].folderid, { username, limit: 6 }),
      (p) => `${p.items.length} in ${p.name}`,
    );
  await step(
    'collections.folders',
    () => client.collections.folders({ username: me.username }),
    (p) => p.items.slice(0, 4).map((f) => f.name),
  );
  await step(
    'collections.all',
    () => client.collections.all({ username: me.username, limit: 6 }),
    (p) => `${p.items.length} items`,
  );
  await step(
    'users.posts',
    () => client.users.posts(username),
    (p) => `${p.items.length} posts`,
  );
  await step(
    'users.watchers',
    () => client.users.watchers(username, 0, 3),
    (p) => p.items.map((e) => e.user.username),
  );
  await step(
    'users.friends',
    () => client.users.friends(me.username, 0, 3),
    (p) => p.items.map((e) => e.user.username),
  );
  await step(
    'users.isWatching',
    () => client.users.isWatching(username),
    (w) => w,
  );

  await step(
    'collections.fave',
    () => client.collections.fave(first.deviationid),
    (n) => n,
  );
  await step(
    'collections.unfave',
    () => client.collections.unfave(first.deviationid),
    (n) => n,
  );
  if (username !== me.username) {
    await step(
      'users.watch',
      () => client.users.watch(username),
      (ok) => ok,
    );
    await step(
      'users.unwatch',
      () => client.users.unwatch(username),
      (ok) => ok,
    );
  }

  await step(
    'messages.feed',
    () => client.messages.feed(),
    (p) => `${p.items.length} items, types=${[...new Set(p.items.map((m) => m.type))].join(',')}`,
  );
  await step(
    'messages.feedback comments',
    () => client.messages.feedback('comments', { limit: 5 }),
    (p) => `${p.items.length} items`,
  );
  await step(
    'messages.mentions',
    () => client.messages.mentions({ limit: 5 }),
    (p) => `${p.items.length} items`,
  );

  const posted = await step(
    'comments.postOnDeviation',
    () => client.comments.postOnDeviation(first.deviationid, 'Nice work!'),
    (c) => c.commentid,
  );
  console.log(`  posted comment ${posted.commentid} (the public API has no delete endpoint; remove it on the site if needed)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
