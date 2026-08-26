import { useInfiniteQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';

import { EmptyState } from '@/design/components/empty-state';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';
import { FeedSourceContext } from '@/features/deviations/deviation-navigation';
import { DeviationThumb } from '@/features/deviations/deviation-thumb';
import type { Deviation } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

import { folderContentsQuery, type FolderKind } from './profile-queries';

const COLUMNS = 3;
const GAP = 2;

const keyExtractor = (item: Deviation) => item.deviationid;

/** Folder contents as a three-column grid. */
export function FolderScreen({ kind, folderId, username, name }: { kind: FolderKind; folderId: string; username: string; name?: string }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const query = useInfiniteQuery(folderContentsQuery(username, kind, folderId));
  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const first = query.data?.pages[0] as { name?: string } | undefined;
  const title = name ?? first?.name ?? (kind === 'gallery' ? 'Gallery' : 'Favourites');
  const cell = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);

  const renderItem = useCallback(
    ({ item }: { item: Deviation }) => (
      <View style={styles.cell}>
        <DeviationThumb deviation={item} size={cell} />
      </View>
    ),
    [cell],
  );
  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [query]);
  const pull = usePullRefresh(query.refetch);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen options={{ title }} />
      <FeedSourceContext.Provider value={{ kind, param: username, folderId: folderId === 'all' ? undefined : folderId }}>
        <FlashList
          data={items}
          numColumns={COLUMNS}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          onEndReached={onEndReached}
          onEndReachedThreshold={1.5}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text variant="heading">{title}</Text>
              <Text tone="secondary">
                {username} · {query.data?.pages[0]?.estimatedTotal ?? items.length} items
              </Text>
            </View>
          }
          ListEmptyComponent={
            query.isPending ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : <EmptyState title="This folder is empty" />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : <View style={styles.loader} />
          }
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
        />
      </FeedSourceContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: space.gutter, paddingTop: space.md, paddingBottom: space.lg, gap: 2 },
  cell: { padding: GAP / 2 },
  loader: { padding: space.xl },
});
