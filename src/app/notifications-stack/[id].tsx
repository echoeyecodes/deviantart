import { useLocalSearchParams } from 'expo-router';

import { StackScreen } from '@/features/notifications/stack-screen';

export default function StackRoute() {
  const { id, kind, title } = useLocalSearchParams<{ id: string; kind?: string; title?: string }>();
  return <StackScreen kind={kind === 'mentions' ? 'mentions' : 'feedback'} stackId={id} title={title} />;
}
