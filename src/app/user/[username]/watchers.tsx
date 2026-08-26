import { useLocalSearchParams } from 'expo-router';

import { UserListScreen } from '@/features/users/user-list-screen';

export default function WatchersRoute() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return <UserListScreen kind="watchers" subject={username} />;
}
