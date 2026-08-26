import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/design/components/icon-button';
import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { useDeviationActions } from '@/features/deviations/deviation-actions';
import { useOpenDeviation, type FeedPosition } from '@/features/deviations/deviation-navigation';
import { feedQuery } from '@/features/deviations/deviation-queries';
import { useDownload } from '@/features/deviations/download';
import { FaveButton } from '@/features/deviations/fave-button';
import { deviationKeys } from '@/features/deviations/query-keys';
import { hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

import { ZoomPage } from './zoom-page';

export interface LightboxScreenProps {
  deviationId: string;
  position?: FeedPosition;
}

/** Full-screen viewer; with a feed position it pages through that feed. */
export function LightboxScreen({ deviationId, position }: LightboxScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const feed = useInfiniteQuery({ ...feedQuery(position?.source ?? { kind: 'home' }), enabled: Boolean(position) });
  const single = queryClient.getQueryData<Deviation>(deviationKeys.summary(deviationId));

  const items = useMemo(() => {
    const list = position ? (feed.data?.pages.flatMap((page) => page.items) ?? []) : [];
    const seen = new Set<string>();
    const withImages = list.filter((item) => hasImage(item) && !seen.has(item.deviationid) && seen.add(item.deviationid));
    if (withImages.length) return withImages;
    return single ? [single] : [];
  }, [feed.data, position, single]);

  const initial = Math.max(
    0,
    items.findIndex((item) => item.deviationid === deviationId),
  );
  const [index, setIndex] = useState(initial);
  const [chrome, setChrome] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const pagerRef = useRef<PagerView>(null);
  const dismissY = useSharedValue(0);
  const chromeOpacity = useSharedValue(1);

  useEffect(() => {
    chromeOpacity.set(withTiming(chrome ? 1 : 0, { duration: 160 }));
  }, [chrome, chromeOpacity]);

  const onPageSelected = useCallback(
    (event: PagerViewOnPageSelectedEvent) => {
      const next = event.nativeEvent.position;
      setIndex(next);
      if (next >= items.length - 3 && feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
    },
    [feed, items.length],
  );

  const dismiss = useCallback(() => router.back(), [router]);
  const toggleChrome = useCallback(() => setChrome((current) => !current), []);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissY.get(), [0, height * 0.6], [1, 0.2], Extrapolation.CLAMP),
  }));
  const chromeStyle = useAnimatedStyle(() => ({
    opacity: chromeOpacity.get() * interpolate(dismissY.get(), [0, 80], [1, 0], Extrapolation.CLAMP),
  }));

  const current = items[index] ?? single;

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />
      {items.length ? (
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          initialPage={initial}
          scrollEnabled={!zoomed}
          onPageSelected={onPageSelected}
          overdrag
        >
          {items.map((item, itemIndex) => (
            <View key={item.deviationid} style={styles.page} collapsable={false}>
              {Math.abs(itemIndex - index) <= 1 ? (
                <ZoomPage deviation={item} dismissY={dismissY} onDismiss={dismiss} onTap={toggleChrome} onZoomChange={setZoomed} />
              ) : null}
            </View>
          ))}
        </PagerView>
      ) : null}
      {current ? (
        <Animated.View style={[styles.chrome, chromeStyle]} pointerEvents={chrome ? 'box-none' : 'none'}>
          <View style={[styles.top, { paddingTop: insets.top }]}>
            <IconButton name="close" label="Close" onPress={dismiss} />
            <Text variant="small" tone="secondary">
              {items.length > 1 ? `${index + 1} / ${items.length}${feed.hasNextPage ? '+' : ''}` : ''}
            </Text>
            <View style={styles.spacer} />
          </View>
          <View style={[styles.bottom, { paddingBottom: insets.bottom + space.md }]}>
            <Caption deviation={current} position={position ? { source: position.source, index } : undefined} />
            <BottomActions deviation={current} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Caption({ deviation, position }: { deviation: Deviation; position?: FeedPosition }) {
  const openDeviation = useOpenDeviation();
  return (
    <View style={styles.caption}>
      <Text variant="bodyLarge" weight="700" numberOfLines={1} onPress={() => openDeviation(deviation, position?.index)}>
        {deviation.title ?? 'Untitled'}
      </Text>
      {deviation.author ? (
        <Text variant="small" tone="secondary" numberOfLines={1}>
          by {deviation.author.username}
        </Text>
      ) : null}
    </View>
  );
}

function BottomActions({ deviation }: { deviation: Deviation }) {
  const openActions = useDeviationActions(deviation);
  const download = useDownload(deviation);
  return (
    <View style={styles.actions}>
      <FaveButton deviation={deviation} size={26} />
      <View style={styles.spacer} />
      <IconButton name="download" label="Save to Photos" size={24} disabled={download.isPending} onPress={() => download.mutate()} />
      <IconButton name="share" label="Share" size={24} onPress={openActions} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { backgroundColor: '#000' },
  pager: { flex: 1 },
  page: { flex: 1 },
  chrome: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  spacer: { flex: 1 },
  bottom: { paddingHorizontal: space.gutter, paddingTop: space.md, gap: space.md, backgroundColor: 'rgba(0,0,0,0.45)' },
  caption: { gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
});
