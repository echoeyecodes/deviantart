import { useLocalSearchParams } from 'expo-router';

import { TopicScreen } from '@/features/feed/topic-screen';

export default function TopicRoute() {
  const { topic, name } = useLocalSearchParams<{ topic: string; name?: string }>();
  return <TopicScreen topic={topic} name={name} />;
}
