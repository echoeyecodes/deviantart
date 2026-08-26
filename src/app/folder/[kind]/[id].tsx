import { useLocalSearchParams } from 'expo-router';

import { FolderScreen } from '@/features/profile/folder-screen';

export default function FolderRoute() {
  const { kind, id, username, name } = useLocalSearchParams<{ kind: string; id: string; username: string; name?: string }>();
  return <FolderScreen kind={kind === 'collections' ? 'collections' : 'gallery'} folderId={id} username={username} name={name} />;
}
