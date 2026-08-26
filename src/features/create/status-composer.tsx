import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useToast } from '@/design/toast/toast-host';
import { profileKeys } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';

import { ComposerFrame } from './composer-frame';
import { Field, Input } from './form-controls';

export function StatusComposer() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const [body, setBody] = useState('');

  const post = useMutation({
    mutationFn: () => api.posting.postStatus(body.trim()),
    onSuccess: () => {
      toast.show({ title: 'Status posted', kind: 'success', icon: 'comment' });
      if (user) void queryClient.invalidateQueries({ queryKey: profileKeys.posts(user.username) });
      router.back();
    },
    onError: (error) => toast.show({ title: "Couldn't post your status", message: error.message, kind: 'error' }),
  });

  return (
    <ComposerFrame
      title="New status"
      submitLabel="Post"
      canSubmit={body.trim().length > 0}
      busy={post.isPending}
      onSubmit={() => post.mutate()}
    >
      <Field label="Status" hint="Plain text; @mentions and #tags become links.">
        <Input value={body} onChangeText={setBody} placeholder="What are you working on?" multiline autoFocus maxLength={2000} />
      </Field>
    </ComposerFrame>
  );
}
