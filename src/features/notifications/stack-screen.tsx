import { FlashList } from '@shopify/flash-list';
import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Divider } from '@/design/components/divider';
import { EmptyState } from '@/design/components/empty-state';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';
import { api } from '@/features/session/api';
import type { Message } from '@/sdk/types';

import { NotificationRow } from './notification-row';

export type StackKind = 'feedback' | 'mentions';

function stackQuery(kind: StackKind, stackId: string) {
  return infiniteQueryOptions({
    queryKey: ['notifications', 'stack', kind, stackId],
    queryFn: ({ pageParam, signal }) =>
      kind === 'mentions'
        ? api.messages.mentionsStack(stackId, pageParam, 24, signal)
        : api.messages.feedbackStack(stackId, pageParam, 24, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasMore ? last.nextOffset : undefined),
  });
}

const keyExtractor = (item: Message) => item.messageid;
const Separator = () => <Divider inset={space.gutter} />;

/** Messages behind a stacked notification. */
export function StackScreen({ kind, stackId, title }: { kind: StackKind; stackId: string; title?: string }) {
  const { colors } = useTheme();
  const query = useInfiniteQuery(stackQuery(kind, stackId));
  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, [query]);
  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen options={{ title: title ?? 'Notifications' }} />
      <FlashList
        data={items}
        renderItem={({ item }) => <NotificationRow message={item} standalone />}
        keyExtractor={keyExtractor}
        ItemSeparatorComponent={Separator}
        onEndReached={onEndReached}
        ListEmptyComponent={
          query.isPending ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : <EmptyState title="Nothing in this stack" />
        }
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { padding: space.xl },
});
