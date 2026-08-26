import { FlashList } from '@shopify/flash-list';
import { infiniteQueryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { CoreBadge } from '@/design/components/core-badge';
import { Divider } from '@/design/components/divider';
import { EmptyState } from '@/design/components/empty-state';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { space, radius } from '@/design/tokens/spacing';
import { useOpenProfile } from '@/features/deviations/deviation-navigation';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import { fontFamily } from '@/design/tokens/typography';
import { Icon } from '@/design/components/icon';
import { formatRelative } from '@/lib/format';
import type { User } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

import { WatchButton } from './watch-button';

export type UserListKind = 'watchers' | 'watching' | 'who-faved';

interface Entry {
  user: User;
  isWatching: boolean | undefined;
  detail: string | undefined;
}

function listQuery(kind: UserListKind, subject: string) {
  return infiniteQueryOptions({
    queryKey: ['user-list', kind, subject],
    queryFn: async ({ pageParam, signal }): Promise<{ items: Entry[]; hasMore: boolean; nextOffset: number | undefined }> => {
      if (kind === 'who-faved') {
        const page = await api.deviations.whoFaved(subject, pageParam, 24, signal);
        return {
          ...page,
          items: page.items.map((entry) => ({
            user: entry.user,
            isWatching: entry.user.is_watching,
            detail: entry.time ? formatRelative(entry.time) : undefined,
          })),
        };
      }
      const page =
        kind === 'watchers'
          ? await api.users.watchers(subject, pageParam, 24, signal)
          : await api.users.friends(subject, pageParam, 24, signal);
      return {
        ...page,
        items: page.items.map((entry) => ({
          user: entry.user,
          isWatching: entry.is_watching,
          detail: entry.lastvisit ? `Active ${formatRelative(entry.lastvisit)}` : undefined,
        })),
      };
    },
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasMore ? last.nextOffset : undefined),
  });
}

const titles: Record<UserListKind, string> = { watchers: 'Watchers', watching: 'Watching', 'who-faved': 'Favourited by' };
const keyExtractor = (entry: Entry) => entry.user.userid;
const Separator = () => <Divider inset={space.gutter} />;

/** Paged user list shared by watchers, watching, and who-faved. */
export function UserListScreen({ kind, subject }: { kind: UserListKind; subject: string }) {
  const { colors } = useTheme();
  const me = useCurrentUser();
  const searchable = kind === 'watching' && me?.username.toLowerCase() === subject.toLowerCase();
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const handle = setTimeout(() => setTerm(input.trim()), 300);
    return () => clearTimeout(handle);
  }, [input]);
  const search = useQuery({
    queryKey: ['friends-search', subject, term.toLowerCase()],
    queryFn: ({ signal }) => api.users.friendsSearch(subject, term, signal),
    enabled: searchable && term.length >= 2,
    staleTime: 60_000,
  });
  const query = useInfiniteQuery(listQuery(kind, subject));
  const items = useMemo(() => {
    if (searchable && term.length >= 2) return (search.data ?? []).map<Entry>((user) => ({ user, isWatching: true, detail: undefined }));
    const seen = new Set<string>();
    return (query.data?.pages.flatMap((page) => page.items) ?? []).filter(
      (entry) => !seen.has(entry.user.userid) && seen.add(entry.user.userid),
    );
  }, [query.data, search.data, searchable, term]);
  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [query]);
  const pull = usePullRefresh(query.refetch);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen options={{ title: titles[kind] }} />
      <FlashList
        data={items}
        renderItem={({ item }) => <UserRow entry={item} />}
        keyExtractor={keyExtractor}
        ItemSeparatorComponent={Separator}
        onEndReached={onEndReached}
        ListHeaderComponent={
          searchable ? (
            <View style={[styles.search, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}>
              <Icon name="search" size={18} tone="tertiary" />
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Search people you watch"
                placeholderTextColor={colors.text.tertiary}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: colors.text.primary }]}
              />
            </View>
          ) : null
        }
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          query.isPending || (searchable && term.length >= 2 && search.isPending) ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <EmptyState title="Nobody here yet" />
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : <View style={styles.loader} />
        }
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}

const UserRow = memo(function UserRow({ entry }: { entry: Entry }) {
  const openProfile = useOpenProfile();
  const { user } = entry;
  return (
    <Pressable onPress={() => openProfile(user.username)} style={styles.row} pressScale={0.99}>
      <Avatar uri={user.usericon} size={44} />
      <View style={styles.text}>
        <View style={styles.name}>
          <Text variant="bodyLarge" weight="700" numberOfLines={1}>
            {user.username}
          </Text>
          <CoreBadge type={user.type} />
        </View>
        {entry.detail ? (
          <Text variant="small" tone="tertiary">
            {entry.detail}
          </Text>
        ) : null}
      </View>
      <WatchButton username={user.username} isWatching={entry.isWatching} size="sm" />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { padding: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.gutter, paddingVertical: space.md },
  text: { flex: 1, gap: 2 },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginHorizontal: space.gutter,
    marginVertical: space.md,
    paddingHorizontal: space.md,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily, fontSize: 15, height: 42 },
});
