import { Stack } from 'expo-router';

import { FeedList } from './feed-list';

export function TagScreen({ tag }: { tag: string }) {
  return (
    <>
      <Stack.Screen options={{ title: `#${tag}` }} />
      <FeedList source={{ kind: 'tag', param: tag }} emptyTitle={`Nothing tagged #${tag}`} contentInsetAdjustmentBehavior="automatic" />
    </>
  );
}
