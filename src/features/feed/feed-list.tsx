import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, type ReactElement } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Divider } from '@/design/components/divider';
import { EmptyState } from '@/design/components/empty-state';
import { Skeleton } from '@/design/components/skeleton';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';
import { FeedCard } from '@/features/deviations/deviation-card';
import { FeedSourceContext } from '@/features/deviations/deviation-navigation';
import { feedQuery, type FeedSource } from '@/features/deviations/deviation-queries';
import { ApiError } from '@/sdk/errors';
import { hasImage, pickImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

type PassThrough = Pick<
  FlashListProps<Deviation>,
  | 'ListHeaderComponent'
  | 'contentContainerStyle'
  | 'contentInset'
  | 'contentOffset'
  | 'scrollIndicatorInsets'
  | 'contentInsetAdjustmentBehavior'
  | 'progressViewOffset'
  | 'keyboardDismissMode'
  | 'onScroll'
  | 'onScrollEndDrag'
  | 'onMomentumScrollEnd'
>;

export interface FeedListProps extends PassThrough {
  source: FeedSource;
  emptyTitle?: string;
  emptyMessage?: string;
  /** Space reserved above the skeleton and error state for an overlaid header. */
  loadingTop?: number;
}

const keyExtractor = (item: Deviation) => item.deviationid;
const getItemType = (item: Deviation) => (hasImage(item) ? 'image' : 'text');
const renderItem = ({ item, index }: { item: Deviation; index: number }) => <FeedCard deviation={item} index={index} />;

function Separator() {
  return <Divider />;
}

/** Infinite feed on FlashList. Cards read optimistic state from the overrides store. */
export function FeedList({
  source,
  emptyTitle = 'Nothing here yet',
  emptyMessage,
  loadingTop = 0,
  ListHeaderComponent,
  ...rest
}: FeedListProps) {
  const { colors } = useTheme();
  const { width, scale } = useWindowDimensions();
  const query = useInfiniteQuery(feedQuery(source));
  const items = useMemo(() => dedupe(query.data?.pages.flatMap((page) => page.items) ?? []), [query.data]);

  const pageCount = query.data?.pages.length ?? 0;
  const lastPage = query.data?.pages[pageCount - 1];
  useEffect(() => {
    if (!lastPage) return;
    const urls = lastPage.items.map((item) => pickImage(item, width, scale)?.src).filter((url): url is string => Boolean(url));
    if (urls.length) void Image.prefetch(urls, { cachePolicy: 'memory-disk' });
    if (pageCount === 1 && query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastPage]);

  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [query]);
  const pull = usePullRefresh(query.refetch);

  const footer = useMemo<ReactElement | null>(() => {
    if (query.isFetchingNextPage) return <ActivityIndicator style={styles.footer} color={colors.brand} />;
    return <View style={styles.footer} />;
  }, [colors.brand, query.isFetchingNextPage]);

  if (query.isPending) return <FeedSkeleton top={loadingTop} />;
  if (query.isError && items.length === 0) {
    return (
      <View style={{ paddingTop: loadingTop }}>
        <EmptyState
          title="Could not load the feed"
          message={query.error instanceof ApiError ? query.error.userMessage : query.error.message}
          actionLabel="Retry"
          onAction={() => void query.refetch()}
        />
      </View>
    );
  }

  return (
    <FeedSourceContext.Provider value={source}>
      <FlashList
        scrollEventThrottle={16}
        {...rest}
        data={items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        onEndReached={onEndReached}
        onEndReachedThreshold={3}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={footer}
        ListEmptyComponent={<EmptyState title={emptyTitle} message={emptyMessage} />}
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={() => void pull.onRefresh()}
            tintColor={colors.brand}
            progressViewOffset={rest.progressViewOffset}
          />
        }
        drawDistance={1600}
      />
    </FeedSourceContext.Provider>
  );
}

function dedupe(items: Deviation[]): Deviation[] {
  const seen = new Set<string>();
  return items.filter((item) => (seen.has(item.deviationid) ? false : (seen.add(item.deviationid), true)));
}

function FeedSkeleton({ top = 0 }: { top?: number }) {
  return (
    <View style={[styles.skeleton, { paddingTop: top }]}>
      {[0, 1].map((index) => (
        <View key={index} style={styles.skeletonCard}>
          <View style={styles.skeletonHeader}>
            <Skeleton width={44} height={44} />
            <View style={styles.skeletonText}>
              <Skeleton width="60%" height={16} />
              <Skeleton width="35%" height={12} />
            </View>
          </View>
          <Skeleton aspectRatio={1.2} borderRadius={0} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { height: 64, justifyContent: 'center' },
  skeleton: { gap: space.lg },
  skeletonCard: { gap: space.md },
  skeletonHeader: { flexDirection: 'row', gap: space.md, alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: space.md },
  skeletonText: { flex: 1, gap: space.sm },
});
