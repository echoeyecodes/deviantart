import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { Button } from '@/design/components/button';
import { CoreBadge } from '@/design/components/core-badge';
import { Icon } from '@/design/components/icon';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';
import { WatchButton } from '@/features/users/watch-button';
import { formatCount, formatDeviantFor, parseTime } from '@/lib/format';
import { pickImage } from '@/sdk/media';
import type { Deviation, UserProfile } from '@/sdk/types';

export interface ProfileHeaderProps {
  profile: UserProfile;
  isOwnProfile: boolean;
  onSignOut?: () => void;
}

const COVER_HEIGHT = 180;

export const ProfileHeader = memo(function ProfileHeader({ profile, isOwnProfile, onSignOut }: ProfileHeaderProps) {
  const { colors } = useTheme();
  const { width, scale } = useWindowDimensions();
  const { user, stats } = profile;
  const [now] = useState(() => Date.now());
  const joined = parseTime(user.details?.joindate);
  const deviantFor = Number.isNaN(joined) ? undefined : formatDeviantFor((now - joined) / 1000);
  // `cover_photo` is an empty string; the cover deviation carries the image with a crop band.
  const coverModule = profile.cover_deviation as
    { cover_deviation?: Deviation; crop_y?: number; crop_height?: number; image_height?: number } | undefined;
  const coverDeviation = coverModule?.cover_deviation;
  const cover = profile.cover_photo || (coverDeviation ? pickImage(coverDeviation, width, scale)?.src : undefined);
  const cropRange = (coverModule?.image_height ?? 0) - (coverModule?.crop_height ?? 0);
  const coverFocus = cropRange > 0 && coverModule?.crop_y !== undefined ? Math.round((coverModule.crop_y / cropRange) * 100) : 50;
  const line = [profile.user_is_artist ? 'Artist' : undefined, profile.artist_level, profile.artist_specialty]
    .filter(Boolean)
    .join('  //  ');

  return (
    <View>
      <View style={[styles.cover, { backgroundColor: colors.bg.secondary }]}>
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={{ top: `${coverFocus}%`, left: '50%' }}
            cachePolicy="memory-disk"
            transition={160}
          />
        ) : null}
        <LinearGradient colors={['transparent', colors.bg.primary]} style={styles.coverFade} />
      </View>

      <View style={styles.identity}>
        <Avatar uri={user.usericon} size={96} />
        <View style={styles.identityText}>
          <View style={styles.nameRow}>
            <Text variant="heading" numberOfLines={1} style={styles.name}>
              {user.username}
            </Text>
            <CoreBadge type={user.type} />
          </View>
          {profile.tagline ? (
            <Text variant="bodyLarge" tone="secondary" numberOfLines={2}>
              {profile.tagline}
            </Text>
          ) : line ? (
            <Text variant="bodyLarge" tone="secondary" numberOfLines={1}>
              {line}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.meta}>
        {deviantFor ? (
          <View style={styles.metaRow}>
            <Icon name="logo" size={18} tone="secondary" />
            <Text tone="secondary">Deviant for {deviantFor}</Text>
          </View>
        ) : null}
        <Text tone="secondary">
          {formatCount(user.stats?.watchers ?? 0)} Watchers • {formatCount(user.stats?.friends ?? 0)} Watching •{' '}
          {formatCount(stats.user_deviations)} Deviations
        </Text>
        <Text tone="secondary">
          {formatCount(stats.profile_pageviews)} Profile Views • {formatCount(stats.user_favourites)} Favourites
        </Text>
      </View>

      <View style={styles.buttons}>
        {isOwnProfile ? (
          <Button.Root variant="secondary" block onPress={onSignOut} style={styles.button}>
            <Button.Icon name="logout" />
            <Button.Label>Sign out</Button.Label>
          </Button.Root>
        ) : (
          <>
            <Button.Root variant="secondary" block style={styles.button}>
              <Button.Label>Send Message</Button.Label>
            </Button.Root>
            <View style={styles.button}>
              <WatchButton username={user.username} isWatching={profile.is_watching} block />
            </View>
          </>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cover: { height: COVER_HEIGHT, overflow: 'hidden' },
  coverFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 80 },
  identity: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.lg,
    paddingHorizontal: space.gutter,
    marginTop: -40,
  },
  identityText: { flex: 1, gap: space.xs, paddingBottom: space.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1 },
  meta: {
    paddingHorizontal: space.gutter,
    paddingTop: space.lg,
    gap: space.xs,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  buttons: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.gutter,
    paddingVertical: space.lg,
  },
  button: { flex: 1 },
});
