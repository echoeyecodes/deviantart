import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/design/navigation';

export default function SearchStack() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Search', headerLargeTitleEnabled: true, headerTransparent: true }} />
    </Stack>
  );
}
