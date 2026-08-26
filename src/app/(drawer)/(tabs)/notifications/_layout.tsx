import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/design/navigation';

export default function NotificationsStack() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Watch', headerLargeTitleEnabled: true, headerTransparent: true }} />
    </Stack>
  );
}
