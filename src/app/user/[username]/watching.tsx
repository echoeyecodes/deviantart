import { useLocalSearchParams } from 'expo-router';

import { UserListScreen } from '@/features/users/user-list-screen';

export default function WatchingRoute() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return <UserListScreen kind="watching" subject={username} />;
}
