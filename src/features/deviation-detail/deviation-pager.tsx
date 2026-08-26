import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view';

import type { FeedPosition } from '@/features/deviations/deviation-navigation';
import { feedQuery } from '@/features/deviations/deviation-queries';
import { deviationKeys } from '@/features/deviations/query-keys';

import { DeviationScreen } from './deviation-screen';

export interface DeviationPagerProps {
  deviationId: string;
  position?: FeedPosition;
}

/** Horizontal pager over the feed a deviation was opened from. Only the current page and its neighbours mount. */
export function DeviationPager({ deviationId, position }: DeviationPagerProps) {
  const queryClient = useQueryClient();
  const feed = useInfiniteQuery({ ...feedQuery(position?.source ?? { kind: 'home' }), enabled: Boolean(position) });
  const ids = useMemo(() => {
    const list = position ? (feed.data?.pages.flatMap((page) => page.items) ?? []) : [];
    for (const item of list) queryClient.setQueryData(deviationKeys.summary(item.deviationid), (existing?: unknown) => existing ?? item);
    const found = [...new Set(list.map((item) => item.deviationid))];
    return found.includes(deviationId) ? found : [deviationId, ...found];
  }, [deviationId, feed.data, position, queryClient]);

  const initial = Math.max(0, ids.indexOf(deviationId));
  const [index, setIndex] = useState(initial);

  const onPageSelected = useCallback(
    (event: PagerViewOnPageSelectedEvent) => {
      const next = event.nativeEvent.position;
      setIndex(next);
      if (next >= ids.length - 3 && feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
    },
    [feed, ids.length],
  );

  if (!position || ids.length <= 1) {
    return <DeviationScreen deviationId={deviationId} />;
  }

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: '' }} />
      <PagerView style={styles.flex} initialPage={initial} offscreenPageLimit={1} onPageSelected={onPageSelected}>
        {ids.map((id, pageIndex) => (
          <View key={id} style={styles.flex} collapsable={false}>
            {Math.abs(pageIndex - index) <= 1 ? (
              <DeviationScreen deviationId={id} position={{ source: position.source, index: pageIndex }} active={pageIndex === index} />
            ) : null}
          </View>
        ))}
      </PagerView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
