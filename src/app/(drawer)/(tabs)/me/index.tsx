import { ProfileScreen } from '@/features/profile/profile-screen';
import { useCurrentUser } from '@/features/session/use-session';

export default function MeTab() {
  const user = useCurrentUser();
  if (!user) return null;
  return <ProfileScreen username={user.username} isOwnProfile />;
}
