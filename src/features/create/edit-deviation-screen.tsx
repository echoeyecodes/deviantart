import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { deviationMetadataQuery, deviationQuery } from '@/features/deviations/deviation-queries';
import { deviationKeys } from '@/features/deviations/query-keys';
import { foldersQuery } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import { hasImage } from '@/sdk/media';
import type { MatureLevel } from '@/sdk/resources/stash';
import type { Deviation, DeviationMetadata } from '@/sdk/types';

import { ComposerFrame } from './composer-frame';
import { ChoiceRow, Field, Input, ToggleRow, parseTags } from './form-controls';

/** Edits the viewer's own deviation; artwork uses `deviation/edit`, journals `journal/update`. */
export function EditDeviationScreen({ deviationId }: { deviationId: string }) {
  const { colors } = useTheme();
  const deviation = useQuery(deviationQuery(deviationId));
  const metadata = useQuery(deviationMetadataQuery(deviationId));
  if (!deviation.data || !metadata.data) {
    return (
      <View style={styles.loader}>
        <Stack.Screen options={{ title: 'Edit' }} />
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  return <EditForm deviation={deviation.data} metadata={metadata.data} />;
}

function EditForm({ deviation, metadata }: { deviation: Deviation; metadata: DeviationMetadata }) {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const isArtwork = hasImage(deviation);
  const folders = useQuery({ ...foldersQuery(user?.username ?? '', 'gallery'), enabled: Boolean(user) && isArtwork });

  const [title, setTitle] = useState(metadata.title);
  const [tags, setTags] = useState(metadata.tags.map((tag) => tag.tag_name).join(' '));
  const [isMature, setIsMature] = useState(metadata.is_mature);
  const [matureLevel, setMatureLevel] = useState<MatureLevel>(metadata.mature_level ?? 'moderate');
  const [allowComments, setAllowComments] = useState(metadata.allows_comments);
  const [galleryIds, setGalleryIds] = useState<string[]>(
    (metadata.galleries ?? []).map((gallery) => String((gallery as { folderid?: string }).folderid ?? '')).filter(Boolean),
  );
  const [isAi, setIsAi] = useState(false);
  const [noAi, setNoAi] = useState(true);

  const save = useMutation({
    mutationFn: async () => {
      const common = { title: title.trim(), tags: parseTags(tags), isMature, allowComments };
      if (isArtwork)
        return api.deviations.edit(deviation.deviationid, {
          ...common,
          matureLevel: isMature ? matureLevel : undefined,
          galleryIds: galleryIds.length ? galleryIds : undefined,
          isAiGenerated: isAi,
          noAi,
        });
      return api.posting.updateJournal(deviation.deviationid, common);
    },
    onSuccess: async () => {
      toast.show({ title: 'Changes saved', kind: 'success' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deviationKeys.detail(deviation.deviationid) }),
        queryClient.invalidateQueries({ queryKey: deviationKeys.metadata(deviation.deviationid) }),
      ]);
      router.back();
    },
    onError: (error) => toast.show({ title: "Couldn't save changes", message: error.message, kind: 'error' }),
  });

  const toggleGallery = (id: string) =>
    setGalleryIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <ComposerFrame
      title={isArtwork ? 'Edit deviation' : 'Edit journal'}
      submitLabel="Save"
      canSubmit={title.trim().length > 0}
      busy={save.isPending}
      onSubmit={() => save.mutate()}
    >
      <Field label="Title">
        <Input value={title} onChangeText={setTitle} maxLength={50} />
      </Field>
      <Field label="Tags" hint="Separate with spaces or commas.">
        <Input value={tags} onChangeText={setTags} autoCapitalize="none" />
      </Field>
      {isArtwork && folders.data?.length ? (
        <Field label="Gallery folders">
          <View style={styles.choices}>
            {folders.data.map((folder) => (
              <ChoiceRow<string>
                key={folder.folderid}
                options={[{ value: folder.folderid, label: folder.name }]}
                value={galleryIds.includes(folder.folderid) ? folder.folderid : ''}
                onChange={() => toggleGallery(folder.folderid)}
              />
            ))}
          </View>
        </Field>
      ) : null}
      <ToggleRow label="Mature content" value={isMature} onValueChange={setIsMature} />
      {isArtwork && isMature ? (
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
      ) : null}
      <ToggleRow label="Allow comments" value={allowComments} onValueChange={setAllowComments} />
      {isArtwork ? (
        <>
          <ToggleRow label="Made with AI" value={isAi} onValueChange={setIsAi} />
          <ToggleRow label="Disallow AI training on this work" value={noAi} onValueChange={setNoAi} />
        </>
      ) : null}
    </ComposerFrame>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
