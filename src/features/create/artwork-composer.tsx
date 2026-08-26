import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { radius, space } from '@/design/tokens/spacing';
import { deviationKeys } from '@/features/deviations/query-keys';
import { foldersQuery, profileKeys } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import type { MatureClassification, MatureLevel } from '@/sdk/resources/stash';

import { ComposerFrame } from './composer-frame';
import { ChoiceRow, Field, Input, ToggleRow, parseTags } from './form-controls';

const CLASSIFICATIONS: { value: MatureClassification; label: string }[] = [
  { value: 'nudity', label: 'Nudity' },
  { value: 'sexual', label: 'Sexual themes' },
  { value: 'gore', label: 'Gore' },
  { value: 'language', label: 'Strong language' },
  { value: 'ideology', label: 'Ideologically sensitive' },
];

/** Uploads the picked image to Sta.sh, then publishes it. */
export function ArtworkComposer() {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const folders = useQuery({ ...foldersQuery(user?.username ?? '', 'gallery'), enabled: Boolean(user) });

  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | undefined>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [galleryIds, setGalleryIds] = useState<string[]>([]);
  const [isMature, setIsMature] = useState(false);
  const [matureLevel, setMatureLevel] = useState<MatureLevel>('moderate');
  const [classification, setClassification] = useState<MatureClassification[]>([]);
  const [allowComments, setAllowComments] = useState(true);
  const [allowDownload, setAllowDownload] = useState(false);
  const [watermark, setWatermark] = useState(false);
  const [isAi, setIsAi] = useState(false);
  const [noAi, setNoAi] = useState(true);
  const [creativeCommons, setCreativeCommons] = useState(false);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show({ title: 'Photo access is needed to pick an image', kind: 'error' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false });
    if (!result.canceled) setAsset(result.assets[0]);
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!asset) throw new Error('Pick an image first');
      const name = asset.fileName ?? `artwork.${asset.mimeType?.split('/')[1] ?? 'jpg'}`;
      const stash = await api.stash.submit({
        file: { uri: asset.uri, name, type: asset.mimeType ?? 'image/jpeg' },
        title: title.trim(),
        artistComments: description.trim() || undefined,
        tags: parseTags(tags),
        isAiGenerated: isAi,
        noAi,
      });
      return api.stash.publish({
        itemId: stash.itemid,
        isMature,
        matureLevel: isMature ? matureLevel : undefined,
        matureClassification: isMature && classification.length ? classification : undefined,
        allowComments,
        allowFreeDownload: allowDownload,
        addWatermark: watermark,
        galleryIds: galleryIds.length ? galleryIds : undefined,
        tags: parseTags(tags),
        isAiGenerated: isAi,
        noAi,
        license: { creative_commons: creativeCommons },
      });
    },
    onSuccess: (result) => {
      toast.show({ title: 'Artwork submitted', message: title.trim(), kind: 'success', icon: 'check' });
      if (user) {
        void queryClient.invalidateQueries({ queryKey: profileKeys.profile(user.username) });
        void queryClient.invalidateQueries({ queryKey: deviationKeys.feed('gallery', user.username) });
      }
      router.back();
      router.push({ pathname: '/deviation/[id]', params: { id: result.deviationid } });
    },
    onError: (error) => toast.show({ title: "Couldn't submit the artwork", message: error.message, kind: 'error' }),
  });

  const toggleClassification = (value: MatureClassification) =>
    setClassification((current) => (current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]));
  const toggleGallery = (id: string) =>
    setGalleryIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <ComposerFrame
      title="Submit artwork"
      submitLabel="Submit"
      canSubmit={Boolean(asset) && title.trim().length > 0}
      busy={submit.isPending}
      onSubmit={() => submit.mutate()}
    >
      <Pressable
        onPress={() => void pick()}
        style={[styles.picker, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
        pressScale={0.99}
      >
        {asset ? (
          <Image source={{ uri: asset.uri }} style={styles.preview} contentFit="contain" />
        ) : (
          <View style={styles.pickerEmpty}>
            <Icon name="plus" size={28} tone="brand" />
            <Text variant="bodyLarge">Choose an image</Text>
            <Text variant="small" tone="tertiary">
              JPG, PNG, or GIF from your photo library
            </Text>
          </View>
        )}
      </Pressable>
      <Field label="Title">
        <Input value={title} onChangeText={setTitle} placeholder="Give it a title" maxLength={50} />
      </Field>
      <Field label="Description">
        <Input value={description} onChangeText={setDescription} placeholder="Tell people about this piece" multiline />
      </Field>
      <Field label="Tags" hint="Separate with spaces or commas.">
        <Input value={tags} onChangeText={setTags} placeholder="digitalart portrait fanart" autoCapitalize="none" />
      </Field>
      {folders.data?.length ? (
        <Field label="Gallery folders">
          <ChoiceRowMulti
            options={folders.data.map((folder) => ({ value: folder.folderid, label: folder.name }))}
            values={galleryIds}
            onToggle={toggleGallery}
          />
        </Field>
      ) : null}
      <ToggleRow label="Mature content" value={isMature} onValueChange={setIsMature} />
      {isMature ? (
        <>
          <Field label="Mature level">
            <ChoiceRow<MatureLevel>
              options={[
                { value: 'moderate', label: 'Moderate' },
                { value: 'strict', label: 'Strict' },
              ]}
              value={matureLevel}
              onChange={setMatureLevel}
            />
          </Field>
          <Field label="Classification">
            <ChoiceRowMulti options={CLASSIFICATIONS} values={classification} onToggle={toggleClassification} />
          </Field>
        </>
      ) : null}
      <ToggleRow label="Allow comments" value={allowComments} onValueChange={setAllowComments} />
      <ToggleRow label="Allow free download" value={allowDownload} onValueChange={setAllowDownload} />
      <ToggleRow label="Add watermark" value={watermark} onValueChange={setWatermark} />
      <ToggleRow
        label="Creative Commons licence"
        detail="Otherwise all rights reserved"
        value={creativeCommons}
        onValueChange={setCreativeCommons}
      />
      <ToggleRow label="Made with AI" value={isAi} onValueChange={setIsAi} />
      <ToggleRow label="Disallow AI training on this work" value={noAi} onValueChange={setNoAi} />
    </ComposerFrame>
  );
}

function ChoiceRowMulti<T extends string>({
  options,
  values,
  onToggle,
}: {
  options: { value: T; label: string }[];
  values: T[];
  onToggle(value: T): void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.choices}>
      {options.map((option) => {
        const active = values.includes(option.value);
        return (
          <Pressable
            key={option.value}
            onPress={() => onToggle(option.value)}
            style={[styles.choice, { backgroundColor: colors.bg.secondary, borderColor: active ? colors.brand : colors.stroke.default }]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: active }}
          >
            <Text variant="body" tone={active ? 'brand' : 'primary'} weight={active ? '600' : '400'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { height: 240, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pickerEmpty: { alignItems: 'center', gap: space.xs },
  preview: { width: '100%', height: '100%' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { paddingHorizontal: space.md, height: 36, justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1 },
});
