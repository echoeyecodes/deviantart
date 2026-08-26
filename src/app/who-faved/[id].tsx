import { useLocalSearchParams } from 'expo-router';

import { UserListScreen } from '@/features/users/user-list-screen';

export default function WhoFavedRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <UserListScreen kind="who-faved" subject={id} />;
}
