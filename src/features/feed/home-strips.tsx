import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Divider } from '@/design/components/divider';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { dailyDeviationsQuery } from '@/features/deviations/deviation-queries';
import { DeviationThumb } from '@/features/deviations/deviation-thumb';
import type { Deviation, Topic } from '@/sdk/types';

const THUMB = 132;

const keyExtractor = (item: Deviation) => item.deviationid;
const renderThumb = ({ item }: { item: Deviation }) => <DeviationThumb deviation={item} size={THUMB} />;

/** Rails above the feed: daily deviations and topics. */
export const HomeStrips = memo(function HomeStrips({ topics }: { topics: Topic[] }) {
  const daily = useQuery(dailyDeviationsQuery());
  const router = useRouter();
  const rails = topics.filter((topic) => (topic.example_deviations?.length ?? topic.deviations?.length ?? 0) > 0).slice(0, 3);
  return (
    <View>
      {daily.data?.length ? <Rail lead="Today's" title="Daily Deviations" items={daily.data} /> : null}
      {rails.map((topic) => (
        <Rail
          key={topic.canonical_name}
          lead="Explore"
          title={topic.name}
          items={topic.example_deviations ?? topic.deviations ?? []}
          action={
            <Pressable
              onPress={() => router.push({ pathname: '/topic/[topic]', params: { topic: topic.canonical_name, name: topic.name } })}
              hitSlop={8}
            >
              <Text variant="body" tone="secondary">
                See all
              </Text>
            </Pressable>
          }
        />
      ))}
    </View>
  );
});

function Rail({ lead, title, items, action }: { lead: string; title: string; items: Deviation[]; action?: React.ReactNode }) {
  return (
    <View>
      <View style={styles.titleRow}>
        <Text variant="heading" weight="400">
          {lead} <Text variant="heading">{title}</Text>
        </Text>
        {action}
      </View>
      <FlashList
        horizontal
        data={items}
        renderItem={renderThumb}
        keyExtractor={keyExtractor}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}
        ItemSeparatorComponent={RailGap}
        style={styles.railList}
      />
      <Divider style={styles.divider} />
    </View>
  );
}

function RailGap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.gutter,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  rail: { paddingHorizontal: space.gutter },
  railList: { height: THUMB },
  gap: { width: space.lg },
  divider: { marginTop: space.xxl },
});
