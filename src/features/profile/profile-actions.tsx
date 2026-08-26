import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Linking, Platform, Share } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { Sheet } from '@/design/sheet/sheet';
import { useSheet } from '@/design/sheet/sheet-host';
import { useToast } from '@/design/toast/toast-host';
import { useSessionStore } from '@/features/session/session-store';
import { useRouter } from 'expo-router';

import { useWatch } from '@/features/users/watch-mutation';
import { useWatchSettingsSheet } from '@/features/users/watch-settings-sheet';
import type { UserProfile } from '@/sdk/types';

/** Profile menu. */
export function ProfileActionsSheet({ profile, isOwnProfile }: { profile: UserProfile; isOwnProfile: boolean }) {
  const toast = useToast();
  const signOut = useSessionStore((state) => state.signOut);
  const watch = useWatch(profile.user.username, profile.is_watching);
  const router = useRouter();
  const openWatchSettings = useWatchSettingsSheet(profile.user.username);
  const username = profile.user.username;
  const url = profile.profile_url || `https://www.deviantart.com/${profile.user.username.toLowerCase()}`;
  const subtitle = [profile.tagline, profile.artist_level, profile.artist_specialty].filter(Boolean)[0];

  return (
    <Sheet.Root>
      <Sheet.Header
        title={profile.user.username}
        subtitle={subtitle ?? url.replace(/^https?:\/\//, '')}
        leading={<Avatar uri={profile.user.usericon} size={48} />}
      />
      <Sheet.Group>
        <Sheet.Item
          icon="share"
          label="Share profile"
          onPress={() => void Share.share({ url, message: Platform.OS === 'android' ? url : profile.user.username })}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="link"
          label="Copy profile link"
          onPress={() => {
            void Clipboard.setStringAsync(url);
            toast.show({ title: 'Link copied', kind: 'success', icon: 'link' });
          }}
        />
        <Sheet.Separator />
        <Sheet.Item icon="forward" label="Open on DeviantArt" detail="deviantart.com" onPress={() => void Linking.openURL(url)} />
      </Sheet.Group>
      <Sheet.Group>
        <Sheet.Item
          icon="eye"
          label="Watchers"
          detail={`${profile.user.stats?.watchers ?? 0}`}
          onPress={() => router.push({ pathname: '/user/[username]/watchers', params: { username } })}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="people"
          label="Watching"
          detail={`${profile.user.stats?.friends ?? 0}`}
          onPress={() => router.push({ pathname: '/user/[username]/watching', params: { username } })}
        />
      </Sheet.Group>
      {isOwnProfile ? (
        <Sheet.Group>
          <Sheet.Item icon="person" label="Edit profile" onPress={() => router.push('/settings/edit-profile')} />
          <Sheet.Separator />
          <Sheet.Item
            icon="collect"
            label="Manage gallery folders"
            onPress={() => router.push({ pathname: '/folders/[kind]', params: { kind: 'gallery' } })}
          />
          <Sheet.Separator />
          <Sheet.Item
            icon="faveActive"
            label="Manage favourites folders"
            onPress={() => router.push({ pathname: '/folders/[kind]', params: { kind: 'collections' } })}
          />
          <Sheet.Separator />
          <Sheet.Item icon="logout" label="Sign out" destructive onPress={() => void signOut()} />
        </Sheet.Group>
      ) : watch.canWatch ? (
        <Sheet.Group>
          {watch.isWatching ? (
            <>
              <Sheet.Item icon="filter" label="Watch settings" detail="Choose what you see from them" onPress={openWatchSettings} />
              <Sheet.Separator />
            </>
          ) : null}
          <Sheet.Item
            icon={watch.isWatching ? 'close' : 'plus'}
            label={watch.isWatching ? `Unwatch ${username}` : `Watch ${username}`}
            destructive={watch.isWatching}
            onPress={watch.toggle}
          />
        </Sheet.Group>
      ) : null}
    </Sheet.Root>
  );
}

export function useProfileActions(profile: UserProfile | undefined, isOwnProfile: boolean) {
  const sheet = useSheet();
  return useCallback(() => {
    if (!profile) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sheet.present(() => <ProfileActionsSheet profile={profile} isOwnProfile={isOwnProfile} />);
  }, [isOwnProfile, profile, sheet]);
}
