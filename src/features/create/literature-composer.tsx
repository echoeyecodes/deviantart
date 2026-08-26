import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useToast } from '@/design/toast/toast-host';
import { foldersQuery, profileKeys } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';

import { ComposerFrame } from './composer-frame';
import { ChoiceRow, Field, Input, ToggleRow, parseTags } from './form-controls';

function toHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function LiteratureComposer() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const folders = useQuery({ ...foldersQuery(user?.username ?? '', 'gallery'), enabled: Boolean(user) });
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [galleryId, setGalleryId] = useState<string>('');
  const [isMature, setIsMature] = useState(false);
  const [allowComments, setAllowComments] = useState(true);

  const create = useMutation({
    mutationFn: () =>
      api.posting.createLiterature({
        title: title.trim(),
        body: toHtml(body.trim()),
        description: description.trim() || undefined,
        tags: parseTags(tags),
        galleryIds: galleryId ? [galleryId] : undefined,
        isMature,
        allowComments,
      }),
    onSuccess: (deviationId) => {
      toast.show({ title: 'Literature published', kind: 'success', icon: 'sparkle' });
      if (user) {
        void queryClient.invalidateQueries({ queryKey: profileKeys.profile(user.username) });
        void queryClient.invalidateQueries({ queryKey: ['deviations', 'feed', 'gallery', user.username] });
      }
      router.back();
      router.push({ pathname: '/deviation/[id]', params: { id: deviationId } });
    },
    onError: (error) => toast.show({ title: "Couldn't publish", message: error.message, kind: 'error' }),
  });

  return (
    <ComposerFrame
      title="New literature"
      submitLabel="Publish"
      canSubmit={title.trim().length > 0 && body.trim().length > 0}
      busy={create.isPending}
      onSubmit={() => create.mutate()}
    >
      <Field label="Title">
        <Input value={title} onChangeText={setTitle} placeholder="Title" autoFocus maxLength={200} />
      </Field>
      <Field label="Text">
        <Input value={body} onChangeText={setBody} placeholder="Write your piece…" multiline style={{ minHeight: 260 }} />
      </Field>
      <Field label="Description" hint="Shown under the piece, like an artist's comment.">
        <Input value={description} onChangeText={setDescription} placeholder="Optional" multiline />
      </Field>
      <Field label="Tags">
        <Input value={tags} onChangeText={setTags} placeholder="poetry shortstory" autoCapitalize="none" />
      </Field>
      {folders.data?.length ? (
        <Field label="Gallery folder">
          <ChoiceRow<string>
            options={[
              { value: '', label: 'Featured only' },
              ...folders.data.map((folder) => ({ value: folder.folderid, label: folder.name })),
            ]}
            value={galleryId}
            onChange={setGalleryId}
          />
        </Field>
      ) : null}
      <ToggleRow label="Mature content" value={isMature} onValueChange={setIsMature} />
      <ToggleRow label="Allow comments" value={allowComments} onValueChange={setAllowComments} />
    </ComposerFrame>
  );
}
