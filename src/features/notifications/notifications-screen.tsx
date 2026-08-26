import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Divider } from '@/design/components/divider';
import { EmptyState } from '@/design/components/empty-state';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { parseTime } from '@/lib/format';
import type { Message } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

import { inboxQuery, type InboxSection } from './notification-queries';
import { NotificationRow } from './notification-row';

const sections: { key: InboxSection; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'comments', label: 'Comments' },
  { key: 'replies', label: 'Replies' },
  { key: 'activity', label: 'Activity' },
  { key: 'mentions', label: 'Mentions' },
];

type Row = { kind: 'day'; key: string; label: string } | { kind: 'message'; key: string; message: Message };

const keyExtractor = (item: Row) => item.key;
const getItemType = (item: Row) => item.kind;

function dayLabel(ts: string | undefined, now: Date): string {
  const time = parseTime(ts);
  if (Number.isNaN(time)) return 'Earlier';
  const date = new Date(time);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.floor((startOfToday - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This week';
  if (diffDays < 30) return 'This month';
  return 'Earlier';
}

/** Notifications grouped by day and filterable by kind. */
export function NotificationsScreen() {
  const { colors } = useTheme();
  const [section, setSection] = useState<InboxSection>('all');
  const inbox = useInfiniteQuery(inboxQuery(section));

  const rows = useMemo<Row[]>(() => {
    const messages = inbox.data?.pages.flatMap((page) => page.items) ?? [];
    const now = new Date();
    const out: Row[] = [];
    let lastLabel: string | undefined;
    for (const message of messages) {
      const label = dayLabel(message.ts, now);
      if (label !== lastLabel) {
        out.push({ kind: 'day', key: `day:${label}`, label });
        lastLabel = label;
      }
      out.push({ kind: 'message', key: message.messageid, message });
    }
    return out;
  }, [inbox.data]);

  const select = useCallback((next: InboxSection) => {
    void Haptics.selectionAsync();
    setSection(next);
  }, []);

  const onEndReached = useCallback(() => {
    if (inbox.hasNextPage && !inbox.isFetchingNextPage) void inbox.fetchNextPage();
  }, [inbox]);
  const pull = usePullRefresh(inbox.refetch);

  const renderItem = useCallback(
    ({ item }: { item: Row }) =>
      item.kind === 'day' ? (
        <Text variant="small" tone="tertiary" weight="600" style={styles.day}>
          {item.label}
        </Text>
      ) : (
        <NotificationRow message={item.message} />
      ),
    [],
  );

  const header = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {sections.map((item) => {
        const active = item.key === section;
        return (
          <Pressable
            key={item.key}
            onPress={() => select(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.bg.tertiary : colors.bg.secondary,
                borderColor: active ? colors.brand : colors.stroke.default,
              },
            ]}
          >
            <Text variant="body" tone={active ? 'brand' : 'primary'} weight="600">
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <FlashList
        data={rows}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          inbox.isPending ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <EmptyState title="Nothing new" message="Comments, favourites, and new work from deviants you watch show up here." />
          )
        }
        ListFooterComponent={inbox.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : null}
        onEndReached={onEndReached}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
        contentInsetAdjustmentBehavior="automatic"
      />
    </View>
  );
}

function Separator({ leadingItem }: { leadingItem?: Row }) {
  if (!leadingItem || leadingItem.kind === 'day') return null;
  return <Divider inset={space.gutter} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { paddingHorizontal: space.gutter, paddingVertical: space.md, gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  day: { paddingHorizontal: space.gutter, paddingTop: space.lg, paddingBottom: space.xs },
  loader: { padding: space.xxxl },
});
