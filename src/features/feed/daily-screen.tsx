import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';

import { EmptyState } from '@/design/components/empty-state';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { DeviationImage } from '@/features/deviations/deviation-image';
import { useOpenDeviation } from '@/features/deviations/deviation-navigation';
import { dailyDeviationsQuery } from '@/features/deviations/deviation-queries';
import { stripHtml } from '@/lib/html';
import { aspectRatio, hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

const keyExtractor = (item: Deviation) => item.deviationid;

/** Daily deviations with the curator's note. */
export function DailyScreen() {
  const { colors } = useTheme();
  const { width, scale } = useWindowDimensions();
  const daily = useQuery(dailyDeviationsQuery());
  const openDeviation = useOpenDeviation();
  const items = useMemo(() => (daily.data ?? []).filter(hasImage), [daily.data]);
  const pull = usePullRefresh(daily.refetch);
  const imageWidth = width - space.gutter * 2;

  const renderItem = useCallback(
    ({ item }: { item: Deviation }) => {
      const ratio = aspectRatio(item) ?? 1;
      return (
        <Pressable onPress={() => openDeviation(item)} style={styles.card} pressScale={0.99}>
          <DeviationImage
            deviation={item}
            width={imageWidth}
            height={Math.min(imageWidth / ratio, 420)}
            scale={scale}
            borderRadius={radius.md}
            contentFit="cover"
          />
          <Text variant="title" numberOfLines={1} style={styles.title}>
            {item.title ?? 'Untitled'}
          </Text>
          <Text variant="small" tone="secondary" numberOfLines={1}>
            by {item.author?.username} · picked by {item.daily_deviation?.giver.username}
          </Text>
          {item.daily_deviation?.body ? (
            <Text variant="body" tone="secondary" numberOfLines={3}>
              {stripHtml(item.daily_deviation.body)}
            </Text>
          ) : null}
        </Pressable>
      );
    },
    [imageWidth, openDeviation, scale],
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen options={{ title: 'Daily Deviations' }} />
      <FlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          daily.isPending ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : <EmptyState title="No picks yet today" />
        }
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: space.gutter, paddingBottom: space.xxxl },
  card: { paddingVertical: space.lg, gap: space.xs },
  title: { paddingTop: space.sm },
  loader: { padding: space.xxxl },
});
