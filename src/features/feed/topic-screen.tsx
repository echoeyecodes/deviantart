import { Stack } from 'expo-router';

import { FeedList } from './feed-list';

export function TopicScreen({ topic, name }: { topic: string; name?: string }) {
  return (
    <>
      <Stack.Screen options={{ title: name ?? topic }} />
      <FeedList
        source={{ kind: 'topic', param: topic }}
        emptyTitle="Nothing in this topic yet"
        contentInsetAdjustmentBehavior="automatic"
      />
    </>
  );
}
