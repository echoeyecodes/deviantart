import { useQuery } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Icon } from '@/design/components/icon';
import { IconButton } from '@/design/components/icon-button';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { topicsQuery } from '@/features/deviations/deviation-queries';
import { DeviationImage } from '@/features/deviations/deviation-image';
import { api } from '@/features/session/api';
import { FeedList } from '@/features/feed/feed-list';

import { ExploreGrid } from './explore-grid';
import { useRecentSearches } from './recent-searches-store';
import { tagSuggestionsQuery } from './search-queries';

/** Search: recent searches and topics while empty, tag suggestions while typing, deviation results on submit. */
export function SearchScreen() {
  const { colors, scheme } = useTheme();
  const router = useRouter();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const recent = useRecentSearches();
  const suggestions = useQuery(tagSuggestionsQuery(input.trim()));

  useEffect(() => {
    const handle = setTimeout(() => setQuery(input.trim()), 400);
    return () => clearTimeout(handle);
  }, [input]);

  const commit = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      setInput(trimmed);
      setQuery(trimmed);
      if (trimmed) recent.add(trimmed);
    },
    [recent],
  );

  const tagRow = suggestions.data?.length ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags} keyboardShouldPersistTaps="handled">
      {suggestions.data.slice(0, 10).map((tag) => (
        <Pressable
          key={tag.tag_name}
          onPress={() => router.push({ pathname: '/tag/[tag]', params: { tag: tag.tag_name } })}
          style={[styles.chip, styles.tagChip, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
        >
          <Text variant="body" tone="brand">
            #{tag.tag_name}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  ) : null;

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: 'Search DeviantArt',
            autoCapitalize: 'none',
            hideWhenScrolling: false,
            tintColor: colors.brand,
            textColor: colors.text.primary,
            headerIconColor: colors.text.secondary,
            hintTextColor: colors.text.tertiary,
            barTintColor: scheme === 'dark' ? colors.bg.tertiary : colors.bg.secondary,
            onChangeText: (event) => setInput(event.nativeEvent.text),
            onSearchButtonPress: (event) => commit(event.nativeEvent.text),
            onCancelButtonPress: () => {
              setInput('');
              setQuery('');
            },
          },
        }}
      />
      {!query ? (
        <ExploreGrid ListHeaderComponent={<Discover onPick={commit} />} />
      ) : (
        <FeedList
          key={query}
          source={{ kind: 'search', param: query }}
          emptyTitle={`No results for “${query}”`}
          ListHeaderComponent={tagRow ?? undefined}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="on-drag"
        />
      )}
    </View>
  );
}

function Discover({ onPick }: { onPick(query: string): void }) {
  const { colors } = useTheme();
  const router = useRouter();
  const recent = useRecentSearches();
  const topics = useQuery(topicsQuery());
  const list = topics.data?.items ?? [];
  const { scale } = useWindowDimensions();
  const top = useQuery({ queryKey: ['top-topics'], queryFn: ({ signal }) => api.browse.topTopics(signal), staleTime: 6 * 60 * 60_000 });
  const tiles = (top.data ?? []).filter((topic) => topic.example_deviations);

  return (
    <View style={styles.discover}>
      {recent.items.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text variant="title">Recent</Text>
            <Pressable onPress={recent.clear} hitSlop={8}>
              <Text variant="small" tone="secondary">
                Clear
              </Text>
            </Pressable>
          </View>
          <View style={styles.wrap}>
            {recent.items.map((item) => (
              <Pressable
                key={item}
                onPress={() => onPick(item)}
                style={[styles.chip, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
              >
                <Icon name="search" size={14} tone="tertiary" />
                <Text variant="body">{item}</Text>
                <IconButton
                  name="close"
                  size={14}
                  tone="tertiary"
                  label={`Remove ${item}`}
                  onPress={() => recent.remove(item)}
                  style={styles.chipClose}
                />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {tiles.length > 0 ? (
        <View style={styles.section}>
          <Text variant="title">Top topics</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.railOuter}>
            {tiles.map((topic) => (
              <Pressable
                key={topic.canonical_name}
                onPress={() => router.push({ pathname: '/topic/[topic]', params: { topic: topic.canonical_name, name: topic.name } })}
                pressScale={0.97}
                style={styles.tile}
                accessibilityRole="button"
                accessibilityLabel={topic.name}
              >
                {topic.example_deviations ? (
                  <DeviationImage
                    deviation={topic.example_deviations}
                    width={150}
                    height={100}
                    scale={scale}
                    borderRadius={radius.md}
                    priority="low"
                  />
                ) : null}
                <View style={[styles.tileScrim, { backgroundColor: colors.overlay }]}>
                  <Text variant="body" weight="700" numberOfLines={1} style={styles.tileLabel}>
                    {topic.name}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      {list.length > 0 ? (
        <View style={styles.section}>
          <Text variant="title">All topics</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.railOuter}>
            {list.map((topic) => (
              <Pressable
                key={topic.canonical_name}
                onPress={() => router.push({ pathname: '/topic/[topic]', params: { topic: topic.canonical_name, name: topic.name } })}
                style={[styles.chip, styles.tagChip, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
              >
                <Text variant="body" weight="500">
                  {topic.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const GAP_HALF = space.sm / 2;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  discover: { paddingTop: space.sm, gap: space.xl, paddingHorizontal: GAP_HALF },
  section: { gap: space.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: space.md,
    paddingRight: space.xs,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  chipClose: { padding: 4 },
  tagChip: { paddingRight: space.md },
  tags: { paddingHorizontal: space.gutter, paddingVertical: space.md, gap: space.sm },
  railOuter: { marginHorizontal: -space.gutter },
  rail: { paddingHorizontal: space.gutter, gap: space.sm },
  tile: { width: 150, height: 100, borderRadius: radius.md, overflow: 'hidden' },
  tileScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.sm, paddingVertical: space.xs },
  tileLabel: { color: '#fff' },
});
