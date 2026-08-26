import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions, Linking } from 'react-native';

import { Divider } from '@/design/components/divider';
import { Icon } from '@/design/components/icon';
import { IconButton } from '@/design/components/icon-button';
import { EmptyState } from '@/design/components/empty-state';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { CommentComposer } from '@/features/comments/comment-composer';
import { CommentRow } from '@/features/comments/comment-row';
import { FeedCard } from '@/features/deviations/deviation-card';
import { FeedSourceContext } from '@/features/deviations/deviation-navigation';
import { feedQuery } from '@/features/deviations/deviation-queries';
import { DeviationThumb } from '@/features/deviations/deviation-thumb';
import { useSessionStore } from '@/features/session/session-store';
import type { Deviation, Comment } from '@/sdk/types';

import { AboutSection } from './about-section';
import { useProfileActions } from './profile-actions';
import { ProfileHeader } from './profile-header';
import {
  ALL_FOLDER,
  folderContentsQuery,
  foldersQuery,
  postsQuery,
  profileCommentsQuery,
  profileQuery,
  tiersQuery,
  type FolderKind,
} from './profile-queries';
import { Button } from '@/design/components/button';
import { usePullRefresh } from '@/lib/use-pull-refresh';
import { ProfileTabs, type ProfileTab } from './profile-tabs';

export interface ProfileScreenProps {
  username: string;
  isOwnProfile?: boolean;
}

type Row =
  | { kind: 'header'; key: string }
  | { kind: 'tabs'; key: string }
  | { kind: 'about'; key: string }
  | { kind: 'rail'; key: string; title: string; items: Deviation[] }
  | { kind: 'folders'; key: string }
  | { kind: 'grid'; key: string; items: Deviation[] }
  | { kind: 'post'; key: string; deviation: Deviation; index: number }
  | { kind: 'comment'; key: string; comment: Comment }
  | { kind: 'composer'; key: string }
  | { kind: 'tier'; key: string; deviation: Deviation }
  | { kind: 'note'; key: string; text: string }
  | { kind: 'loading'; key: string }
  | { kind: 'empty'; key: string; title: string };

const COLUMNS = 3;
const GAP = 2;
const THUMB = 116;

const keyExtractor = (row: Row) => row.key;
const getItemType = (row: Row) => row.kind;

/** Profile as a single FlashList: header, sticky tab strip, then the active tab's rows. */
export function ProfileScreen({ username, isOwnProfile = false }: ProfileScreenProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const signOut = useSessionStore((state) => state.signOut);
  const router = useRouter();
  const [tab, setTab] = useState<ProfileTab>('home');
  const [folder, setFolder] = useState<Record<FolderKind, string>>({ gallery: ALL_FOLDER, collections: ALL_FOLDER });

  const profile = useQuery(profileQuery(username));
  const openActions = useProfileActions(profile.data, isOwnProfile);
  const folderKind: FolderKind = tab === 'favourites' ? 'collections' : 'gallery';
  const isGrid = tab === 'gallery' || tab === 'favourites';
  const folders = useQuery({ ...foldersQuery(username, folderKind), enabled: isGrid });
  const contents = useInfiniteQuery({ ...folderContentsQuery(username, folderKind, folder[folderKind]), enabled: isGrid });
  const posts = useInfiniteQuery({ ...postsQuery(username), enabled: tab === 'posts' });
  const comments = useInfiniteQuery({ ...profileCommentsQuery(username), enabled: tab === 'comments' });
  const tiers = useQuery({ ...tiersQuery(username), enabled: tab === 'subscriptions' });
  const recent = useInfiniteQuery({ ...feedQuery({ kind: 'gallery', param: username }), enabled: tab === 'home' });
  const faves = useInfiniteQuery({ ...feedQuery({ kind: 'collections', param: username }), enabled: tab === 'home' });

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [
      { kind: 'header', key: 'header' },
      { kind: 'tabs', key: 'tabs' },
    ];
    if (!profile.data) return out;
    switch (tab) {
      case 'home': {
        out.push({ kind: 'about', key: 'about' });
        const recentItems = recent.data?.pages[0]?.items.slice(0, 12) ?? [];
        const faveItems = faves.data?.pages[0]?.items.slice(0, 12) ?? [];
        if (recentItems.length) out.push({ kind: 'rail', key: 'rail:recent', title: 'Recent Deviations', items: recentItems });
        if (faveItems.length) out.push({ kind: 'rail', key: 'rail:faves', title: 'Favourites', items: faveItems });
        if (recent.isPending || faves.isPending) out.push({ kind: 'loading', key: 'loading' });
        break;
      }
      case 'gallery':
      case 'favourites': {
        out.push({ kind: 'folders', key: `folders:${folderKind}` });
        const items = contents.data?.pages.flatMap((page) => page.items) ?? [];
        for (let i = 0; i < items.length; i += COLUMNS)
          out.push({ kind: 'grid', key: `grid:${folderKind}:${items[i].deviationid}`, items: items.slice(i, i + COLUMNS) });
        if (contents.isPending || contents.isFetchingNextPage) out.push({ kind: 'loading', key: 'loading' });
        else if (items.length === 0) out.push({ kind: 'empty', key: 'empty', title: 'This folder is empty' });
        break;
      }
      case 'posts': {
        const items = posts.data?.pages.flatMap((page) => page.items) ?? [];
        items.forEach((deviation, index) => out.push({ kind: 'post', key: `post:${deviation.deviationid}`, deviation, index }));
        if (posts.isPending || posts.isFetchingNextPage) out.push({ kind: 'loading', key: 'loading' });
        else if (items.length === 0) out.push({ kind: 'empty', key: 'empty', title: 'No posts yet' });
        break;
      }
      case 'comments': {
        out.push({ kind: 'composer', key: 'composer' });
        const items = comments.data?.pages.flatMap((page) => page.thread) ?? [];
        items.forEach((comment) => out.push({ kind: 'comment', key: `comment:${comment.commentid}`, comment }));
        if (comments.isPending || comments.isFetchingNextPage) out.push({ kind: 'loading', key: 'loading' });
        else if (items.length === 0) out.push({ kind: 'empty', key: 'empty', title: 'No comments on this profile yet' });
        break;
      }
      case 'subscriptions': {
        const items = tiers.data ?? [];
        items.forEach((deviation) => out.push({ kind: 'tier', key: `tier:${deviation.deviationid}`, deviation }));
        if (tiers.isPending) out.push({ kind: 'loading', key: 'loading' });
        else if (items.length === 0) out.push({ kind: 'empty', key: 'empty', title: 'No subscription tiers' });
        else out.push({ kind: 'note', key: 'note', text: 'Subscribing is handled on deviantart.com.' });
        break;
      }
      case 'about':
        out.push({ kind: 'about', key: 'about' });
        break;
    }
    return out;
  }, [
    comments.data,
    comments.isFetchingNextPage,
    comments.isPending,
    contents.data,
    contents.isFetchingNextPage,
    contents.isPending,
    faves.data,
    faves.isPending,
    folderKind,
    posts.data,
    posts.isFetchingNextPage,
    posts.isPending,
    profile.data,
    recent.data,
    recent.isPending,
    tab,
    tiers.data,
    tiers.isPending,
  ]);

  const onEndReached = useCallback(() => {
    const query = isGrid ? contents : tab === 'posts' ? posts : tab === 'comments' ? comments : undefined;
    if (query?.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [comments, contents, isGrid, posts, tab]);

  const onRefresh = useCallback(() => {
    return Promise.all([
      profile.refetch(),
      isGrid ? contents.refetch() : undefined,
      tab === 'posts' ? posts.refetch() : undefined,
      tab === 'comments' ? comments.refetch() : undefined,
      tab === 'subscriptions' ? tiers.refetch() : undefined,
      tab === 'home' ? Promise.all([recent.refetch(), faves.refetch()]) : undefined,
    ]);
  }, [comments, contents, faves, isGrid, posts, profile, recent, tab, tiers]);
  const pull = usePullRefresh(onRefresh);

  const selectFolder = useCallback(
    (id: string) => {
      void Haptics.selectionAsync();
      setFolder((current) => ({ ...current, [folderKind]: id }));
    },
    [folderKind],
  );

  const cell = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      switch (item.kind) {
        case 'header':
          return profile.data ? (
            <ProfileHeader profile={profile.data} isOwnProfile={isOwnProfile} onSignOut={() => void signOut()} />
          ) : null;
        case 'tabs':
          return <ProfileTabs active={tab} onChange={setTab} />;
        case 'about':
          return profile.data ? <AboutSection profile={profile.data} /> : null;
        case 'rail':
          return <Rail title={item.title} items={item.items} />;
        case 'folders':
          return (
            <FolderChips
              folders={[{ folderid: ALL_FOLDER, name: 'All', size: undefined }, ...(folders.data ?? [])]}
              active={folder[folderKind]}
              onSelect={selectFolder}
              onBrowse={() => router.push({ pathname: '/folders/[kind]', params: { kind: folderKind, username } })}
            />
          );
        case 'grid':
          return (
            <View style={styles.gridRow}>
              {item.items.map((deviation) => (
                <View key={deviation.deviationid} style={styles.cell}>
                  <DeviationThumb deviation={deviation} size={cell} />
                </View>
              ))}
            </View>
          );
        case 'post':
          return (
            <View>
              <FeedCard deviation={item.deviation} index={item.index} />
              <Divider />
            </View>
          );
        case 'comment':
          return <CommentRow comment={item.comment} />;
        case 'composer':
          return <ProfileCommentComposer username={username} />;
        case 'tier':
          return <TierRow deviation={item.deviation} />;
        case 'note':
          return (
            <Text variant="small" tone="tertiary" style={styles.note}>
              {item.text}
            </Text>
          );
        case 'loading':
          return <ActivityIndicator color={colors.brand} style={styles.loader} />;
        case 'empty':
          return <EmptyState title={item.title} />;
      }
    },
    [cell, colors.brand, folder, folderKind, folders.data, isOwnProfile, profile.data, router, selectFolder, signOut, tab, username],
  );

  if (profile.isPending) {
    return (
      <View style={styles.flex}>
        <Stack.Screen options={{ title: username }} />
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      </View>
    );
  }
  if (profile.isError || !profile.data) {
    return (
      <View style={styles.flex}>
        <Stack.Screen options={{ title: username }} />
        <EmptyState
          title="Could not load this profile"
          message={profile.error?.message}
          actionLabel="Retry"
          onAction={() => void profile.refetch()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen
        options={{
          title: profile.data.user.username,
          headerRight: Platform.OS === 'ios' ? undefined : () => <IconButton name="more" label="Profile options" onPress={openActions} />,
          unstable_headerRightItems: () => [
            { type: 'button', label: 'Options', icon: { type: 'sfSymbol', name: 'ellipsis' }, onPress: openActions },
          ],
        }}
      />
      <FeedSourceContext.Provider value={tab === 'posts' ? undefined : { kind: folderKind, param: username }}>
        <FlashList
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemType={getItemType}
          stickyHeaderIndices={[1]}
          onEndReached={onEndReached}
          onEndReachedThreshold={1.5}
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
          ListFooterComponent={<View style={styles.footer} />}
          drawDistance={1200}
        />
      </FeedSourceContext.Provider>
    </View>
  );
}

function ProfileCommentComposer({ username }: { username: string }) {
  return (
    <View style={styles.composer}>
      <CommentComposer target={{ kind: 'profile', username }} />
    </View>
  );
}

/** Tiers are deviations; price and perks live in `tier`. */
function TierRow({ deviation }: { deviation: Deviation }) {
  const { colors } = useTheme();
  const tier = deviation.tier;
  return (
    <View style={[styles.tier, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.subtle }]}>
      <View style={styles.tierHead}>
        <Text variant="title" style={styles.tierTitle} numberOfLines={1}>
          {deviation.title ?? 'Tier'}
        </Text>
        {tier?.dollar_price ? <Text variant="title">${tier.dollar_price}/mo</Text> : null}
      </View>
      {tier?.stats ? (
        <Text variant="small" tone="secondary">
          {tier.stats.subscribers ?? 0} subscribers · {tier.stats.deviations ?? 0} deviations · {tier.stats.posts ?? 0} posts
        </Text>
      ) : null}
      {tier?.benefits?.length ? (
        <View style={styles.benefits}>
          {tier.benefits.map((benefit) => (
            <Text key={benefit} variant="body">
              • {benefit}
            </Text>
          ))}
        </View>
      ) : null}
      <Button.Root
        variant={tier?.is_user_subscribed ? 'secondary' : 'brand'}
        size="sm"
        onPress={() => void Linking.openURL(deviation.url ?? 'https://www.deviantart.com')}
      >
        <Button.Icon name="crown" />
        <Button.Label>{tier?.is_user_subscribed ? 'Subscribed' : 'Subscribe on DeviantArt'}</Button.Label>
      </Button.Root>
    </View>
  );
}

function Rail({ title, items }: { title: string; items: Deviation[] }) {
  return (
    <View style={styles.rail}>
      <Text variant="heading" style={styles.sectionTitle}>
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.railContent}>
        {items.map((deviation) => (
          <DeviationThumb key={deviation.deviationid} deviation={deviation} size={THUMB} />
        ))}
      </ScrollView>
    </View>
  );
}

function FolderChips({
  folders,
  active,
  onSelect,
  onBrowse,
}: {
  folders: { folderid: string; name: string; size?: number }[];
  active: string;
  onSelect(id: string): void;
  onBrowse(): void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.folders}>
      <Pressable
        onPress={onBrowse}
        style={[styles.folder, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
        accessibilityRole="button"
        accessibilityLabel="Browse folders"
      >
        <Icon name="collect" size={18} tone="secondary" />
      </Pressable>
      {folders.map((entry) => {
        const selected = entry.folderid === active;
        return (
          <Pressable
            key={entry.folderid}
            onPress={() => onSelect(entry.folderid)}
            style={[styles.folder, { backgroundColor: colors.bg.secondary, borderColor: selected ? colors.brand : colors.stroke.default }]}
          >
            <Text variant="bodyLarge" weight={selected ? '700' : '400'} tone={selected ? 'brand' : 'primary'}>
              {entry.name}
            </Text>
            {entry.size !== undefined ? (
              <Text variant="small" tone="tertiary">
                {entry.size}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { padding: space.xxxl },
  footer: { height: space.xxxl },
  rail: { paddingTop: space.lg },
  sectionTitle: { paddingHorizontal: space.gutter, paddingBottom: space.md },
  railContent: { paddingHorizontal: space.gutter, gap: space.md },
  folders: { paddingHorizontal: space.gutter, paddingVertical: space.md, gap: space.sm },
  folder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  gridRow: { flexDirection: 'row', gap: GAP, paddingBottom: GAP },
  cell: { flex: 1 },
  composer: { paddingTop: space.sm },
  note: { paddingHorizontal: space.gutter, paddingVertical: space.lg },
  tier: { marginHorizontal: space.gutter, marginTop: space.md, padding: space.lg, borderRadius: radius.md, borderWidth: 1, gap: space.md },
  tierHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  tierTitle: { flexShrink: 1 },
  benefits: { gap: space.xs },
});
