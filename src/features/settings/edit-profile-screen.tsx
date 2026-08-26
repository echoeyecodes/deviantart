import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { space } from '@/design/tokens/spacing';
import { ComposerFrame } from '@/features/create/composer-frame';
import { ChoiceRow, Field, Input, ToggleRow } from '@/features/create/form-controls';
import { profileKeys, profileQuery } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useSessionStore } from '@/features/session/session-store';
import { useCurrentUser } from '@/features/session/use-session';
import { ARTIST_LEVELS, ARTIST_SPECIALTIES } from '@/sdk/resources/users';
import type { UserProfile } from '@/sdk/types';

/** Fields accepted by `user/profile/update`, plus the avatar. */
export function EditProfileScreen() {
  const { colors } = useTheme();
  const user = useCurrentUser();
  const username = user?.username ?? '';
  const profile = useQuery({ ...profileQuery(username), enabled: Boolean(username) });
  if (!profile.data) {
    return (
      <View style={styles.loader}>
        <Stack.Screen options={{ title: 'Edit profile' }} />
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  return <EditProfileForm profile={profile.data} />;
}

/** Mounted once the profile has loaded so fields start from current values. */
function EditProfileForm({ profile: loaded }: { profile: UserProfile }) {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const refreshUser = useSessionStore((state) => state.refreshUser);
  const username = user?.username ?? '';
  const countries = useQuery({
    queryKey: ['countries'],
    queryFn: ({ signal }) => api.users.countries(signal),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const [tagline, setTagline] = useState(loaded.tagline ?? '');
  const [website, setWebsite] = useState(loaded.website ?? '');
  const [websiteLabel, setWebsiteLabel] = useState('');
  const [isArtist, setIsArtist] = useState(loaded.user_is_artist);
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(
    (Math.max(0, ARTIST_LEVELS.indexOf((loaded.artist_level ?? 'None') as (typeof ARTIST_LEVELS)[number])) as 0 | 1 | 2 | 3) || 0,
  );
  const [specialty, setSpecialty] = useState(
    Math.max(0, ARTIST_SPECIALTIES.indexOf((loaded.artist_specialty ?? 'None') as (typeof ARTIST_SPECIALTIES)[number])),
  );
  const [countryId, setCountryId] = useState<number | undefined>(loaded.countryid || undefined);
  const [countryFilter, setCountryFilter] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | undefined>();

  const save = useMutation({
    mutationFn: async () => {
      if (avatarUri) {
        const extension = avatarUri.split('.').pop()?.toLowerCase() ?? 'jpg';
        await api.users.updateAvatar({
          uri: avatarUri,
          name: `avatar.${extension}`,
          type: extension === 'png' ? 'image/png' : extension === 'gif' ? 'image/gif' : 'image/jpeg',
        });
      }
      await api.users.updateProfile({
        tagline,
        website,
        websiteLabel: websiteLabel || undefined,
        userIsArtist: isArtist,
        artistLevel: isArtist ? level : undefined,
        artistSpecialty: isArtist ? specialty : undefined,
        countryId,
      });
    },
    onSuccess: async () => {
      toast.show({ title: 'Profile updated', kind: 'success' });
      await Promise.all([queryClient.invalidateQueries({ queryKey: profileKeys.profile(username) }), refreshUser()]);
      router.back();
    },
    onError: (error) => toast.show({ title: "Couldn't save your profile", message: error.message, kind: 'error' }),
  });

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const countryOptions = (countries.data ?? [])
    .filter((country) => !countryFilter || country.name.toLowerCase().includes(countryFilter.toLowerCase()))
    .slice(0, 12);

  return (
    <ComposerFrame title="Edit profile" submitLabel="Save" canSubmit busy={save.isPending} onSubmit={() => save.mutate()}>
      <Pressable onPress={() => void pickAvatar()} style={styles.avatarRow} pressScale={0.98}>
        <Avatar uri={avatarUri ?? user?.usericon} size={72} />
        <View style={styles.avatarText}>
          <Text variant="bodyLarge" weight="600">
            Change avatar
          </Text>
          <Text variant="small" tone="tertiary">
            Square image, up to 50 KB works best
          </Text>
        </View>
      </Pressable>
      <Field label="Tagline">
        <Input value={tagline} onChangeText={setTagline} placeholder="A line under your name" maxLength={100} />
      </Field>
      <Field label="Website">
        <Input value={website} onChangeText={setWebsite} placeholder="https://" autoCapitalize="none" keyboardType="url" />
      </Field>
      <Field label="Website label">
        <Input value={websiteLabel} onChangeText={setWebsiteLabel} placeholder="Portfolio" />
      </Field>
      <ToggleRow label={"I'm an artist"} value={isArtist} onValueChange={setIsArtist} />
      {isArtist ? (
        <>
          <Field label="Level">
            <ChoiceRow<0 | 1 | 2 | 3>
              options={ARTIST_LEVELS.map((label, index) => ({ value: index as 0 | 1 | 2 | 3, label }))}
              value={level}
              onChange={setLevel}
            />
          </Field>
          <Field label="Specialty">
            <ChoiceRow<number>
              options={ARTIST_SPECIALTIES.map((label, index) => ({ value: index, label }))}
              value={specialty}
              onChange={setSpecialty}
            />
          </Field>
        </>
      ) : null}
      <Field
        label="Country"
        hint={countryId ? (countries.data?.find((country) => country.countryid === countryId)?.name ?? '') : 'Not set'}
      >
        <Input value={countryFilter} onChangeText={setCountryFilter} placeholder="Search countries" />
        {countryFilter ? (
          <ChoiceRow<number>
            options={countryOptions.map((country) => ({ value: country.countryid, label: country.name }))}
            value={countryId ?? -1}
            onChange={(next) => {
              setCountryId(next);
              setCountryFilter('');
            }}
          />
        ) : null}
      </Field>
      <Text variant="small" tone="tertiary">
        Interests, social links, and badges can be edited on deviantart.com.
      </Text>
    </ComposerFrame>
  );
}

const styles = StyleSheet.create({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  avatarText: { flex: 1, gap: 2 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
