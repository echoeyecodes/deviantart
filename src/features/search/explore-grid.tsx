import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo, type ReactElement } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { DeviationImage } from '@/features/deviations/deviation-image';
import { useOpenDeviation } from '@/features/deviations/deviation-navigation';
import { feedQuery } from '@/features/deviations/deviation-queries';
import { aspectRatio, hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

const COLUMNS = 2;
const GAP = space.sm;

const keyExtractor = (item: Deviation) => item.deviationid;

export interface ExploreGridProps {
  ListHeaderComponent?: ReactElement;
}

/** Masonry of the home feed shown behind the search bar. */
export function ExploreGrid({ ListHeaderComponent }: ExploreGridProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const query = useInfiniteQuery(feedQuery({ kind: 'home' }));
  const items = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages.flatMap((page) => page.items) ?? []).filter(
      (item) => hasImage(item) && !seen.has(item.deviationid) && seen.add(item.deviationid),
    );
  }, [query.data]);
  const cell = Math.floor((width - space.gutter * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const renderItem = useCallback(({ item }: { item: Deviation }) => <ExploreTile deviation={item} width={cell} />, [cell]);
  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [query]);
  const pull = usePullRefresh(query.refetch);

  return (
    <FlashList
      data={items}
      masonry
      numColumns={COLUMNS}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      onEndReached={onEndReached}
      onEndReachedThreshold={2}
      ListHeaderComponent={
        <View>
          {ListHeaderComponent}
          <Text variant="heading" style={styles.title}>
            For you
          </Text>
        </View>
      }
      ListFooterComponent={
        query.isFetchingNextPage || query.isPending ? (
          <ActivityIndicator color={colors.brand} style={styles.footer} />
        ) : (
          <View style={styles.footer} />
        )
      }
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
    />
  );
}

const ExploreTile = memo(function ExploreTile({ deviation, width }: { deviation: Deviation; width: number }) {
  const { scale } = useWindowDimensions();
  const openDeviation = useOpenDeviation();
  const ratio = Math.min(1.35, Math.max(0.62, aspectRatio(deviation) ?? 1));
  const height = Math.round(width / ratio);
  return (
    <View style={styles.tile}>
      <Pressable
        onPress={() => openDeviation(deviation)}
        pressScale={0.97}
        accessibilityRole="imagebutton"
        accessibilityLabel={deviation.title}
      >
        <DeviationImage deviation={deviation} width={width} height={height} scale={scale} borderRadius={radius.md} priority="low" />
        <View style={styles.caption}>
          <Text variant="small" weight="600" numberOfLines={1}>
            {deviation.title ?? 'Untitled'}
          </Text>
          <Text variant="caption" tone="tertiary" numberOfLines={1}>
            {deviation.author?.username}
          </Text>
        </View>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.gutter - GAP / 2 },
  tile: { padding: GAP / 2, paddingBottom: space.md },
  caption: { paddingTop: space.sm, paddingHorizontal: 2, gap: 1 },
  title: { paddingHorizontal: GAP / 2, paddingTop: space.xl, paddingBottom: space.md },
  footer: { height: 80, justifyContent: 'center' },
});
