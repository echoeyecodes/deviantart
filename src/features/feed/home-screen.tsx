import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme-context';
import { topicsQuery, type FeedSource } from '@/features/deviations/deviation-queries';

import { AppHeader, APP_HEADER_HEIGHT } from './app-header';
import { useCollapsingHeader } from './collapsing-header';
import { FeedList } from './feed-list';
import { HomeStrips } from './home-strips';
import { TOPIC_BAR_HEIGHT, TopicBar, type TopicBarItem } from './topic-bar';

interface Page extends TopicBarItem {
  source: FeedSource;
  emptyTitle?: string;
}

/** Home pager: All, Watch, then one page per topic. Pages stay mounted after first visit. */
export function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topics = useQuery(topicsQuery());
  const pagerRef = useRef<PagerView>(null);
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  const pages = useMemo<Page[]>(
    () => [
      { key: 'all', label: 'All', source: { kind: 'home' } },
      { key: 'watch', label: 'Watch', source: { kind: 'watch' }, emptyTitle: 'Nothing from the deviants you watch yet' },
      ...(topics.data?.items ?? []).map<Page>((topic) => ({
        key: topic.canonical_name,
        label: topic.name,
        source: { kind: 'topic', param: topic.canonical_name },
      })),
    ],
    [topics.data],
  );

  const chromeHeight = insets.top + APP_HEADER_HEIGHT + TOPIC_BAR_HEIGHT;
  const header = useCollapsingHeader(APP_HEADER_HEIGHT, Platform.OS === 'ios' ? chromeHeight : 0);

  const listInsets =
    Platform.OS === 'ios'
      ? { contentInset: { top: chromeHeight }, contentOffset: { x: 0, y: -chromeHeight }, scrollIndicatorInsets: { top: chromeHeight } }
      : { contentContainerStyle: { paddingTop: chromeHeight }, progressViewOffset: chromeHeight };

  const selectPage = useCallback((next: number) => {
    pagerRef.current?.setPage(next);
  }, []);

  const onPageSelected = useCallback(
    (event: PagerViewOnPageSelectedEvent) => {
      const next = event.nativeEvent.position;
      setIndex(next);
      setVisited((current) => (current.has(next) ? current : new Set(current).add(next)));
      header.reveal();
      void Haptics.selectionAsync();
    },
    [header],
  );

  const strips = useMemo(() => (topics.data?.items ? <HomeStrips topics={topics.data.items} /> : null), [topics.data]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.primary }]}>
      <PagerView ref={pagerRef} style={styles.pager} initialPage={0} offscreenPageLimit={1} onPageSelected={onPageSelected}>
        {pages.map((page, pageIndex) => (
          <View key={page.key} style={styles.page} collapsable={false}>
            {visited.has(pageIndex) ? (
              <FeedList
                source={page.source}
                ListHeaderComponent={pageIndex === 0 ? strips : null}
                onScroll={header.onScroll}
                onScrollEndDrag={header.onScrollEndDrag}
                onMomentumScrollEnd={header.onMomentumScrollEnd}
                loadingTop={chromeHeight}
                emptyTitle={page.emptyTitle}
                {...listInsets}
              />
            ) : null}
          </View>
        ))}
      </PagerView>
      <Animated.View
        style={[styles.chrome, { paddingTop: insets.top, backgroundColor: colors.bg.primary }, header.headerStyle]}
        pointerEvents="box-none"
      >
        <Animated.View style={header.collapsedPartStyle}>
          <AppHeader />
        </Animated.View>
        <TopicBar items={pages} selectedIndex={index} onSelect={selectPage} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pager: { flex: 1 },
  page: { flex: 1 },
  chrome: { position: 'absolute', top: 0, left: 0, right: 0 },
});
