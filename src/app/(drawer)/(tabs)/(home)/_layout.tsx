import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/design/navigation';

export default function HomeStack() {
  const screenOptions = useStackScreenOptions();
  return <Stack screenOptions={{ ...screenOptions, headerShown: false }} />;
}
