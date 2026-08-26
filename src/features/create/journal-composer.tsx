import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useToast } from '@/design/toast/toast-host';
import { profileKeys } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';

import { ComposerFrame } from './composer-frame';
import { Field, Input, ToggleRow, parseTags } from './form-controls';

/** Journal bodies are HTML; paragraphs become `<p>` blocks. */
function toHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function JournalComposer() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [isMature, setIsMature] = useState(false);
  const [allowComments, setAllowComments] = useState(true);

  const create = useMutation({
    mutationFn: () =>
      api.posting.createJournal({ title: title.trim(), body: toHtml(body.trim()), tags: parseTags(tags), isMature, allowComments }),
    onSuccess: () => {
      toast.show({ title: 'Journal published', kind: 'success', icon: 'sparkle' });
      if (user) void queryClient.invalidateQueries({ queryKey: profileKeys.posts(user.username) });
      router.back();
    },
    onError: (error) => toast.show({ title: "Couldn't publish the journal", message: error.message, kind: 'error' }),
  });

  return (
    <ComposerFrame
      title="New journal"
      submitLabel="Publish"
      canSubmit={title.trim().length > 0 && body.trim().length > 0}
      busy={create.isPending}
      onSubmit={() => create.mutate()}
    >
      <Field label="Title">
        <Input value={title} onChangeText={setTitle} placeholder="Journal title" autoFocus maxLength={200} />
      </Field>
      <Field label="Body">
        <Input value={body} onChangeText={setBody} placeholder="Write your journal…" multiline style={{ minHeight: 220 }} />
      </Field>
      <Field label="Tags" hint="Separate with spaces or commas.">
        <Input value={tags} onChangeText={setTags} placeholder="art process update" autoCapitalize="none" />
      </Field>
      <ToggleRow label="Mature content" value={isMature} onValueChange={setIsMature} />
      <ToggleRow label="Allow comments" value={allowComments} onValueChange={setAllowComments} />
    </ComposerFrame>
  );
}
