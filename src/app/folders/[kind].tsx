import { useLocalSearchParams } from 'expo-router';

import { FoldersScreen } from '@/features/profile/folders-screen';

export default function FoldersRoute() {
  const { kind, username } = useLocalSearchParams<{ kind: string; username?: string }>();
  return <FoldersScreen kind={kind === 'collections' ? 'collections' : 'gallery'} username={username} />;
}
