import { useMutation, useQueryClient } from '@tanstack/react-query';
import { forwardRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/design/components/icon-button';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { radius, space } from '@/design/tokens/spacing';
import { fontFamily } from '@/design/tokens/typography';
import { useOverridesStore } from '@/features/deviations/overrides-store';
import { deviationKeys } from '@/features/deviations/query-keys';
import { api } from '@/features/session/api';

export type CommentTarget =
  { kind: 'deviation'; deviationId: string } | { kind: 'profile'; username: string } | { kind: 'status'; statusId: string };

export interface CommentComposerProps {
  /** Defaults to `deviation`. */
  target?: CommentTarget;
  itemId?: string;
  currentCount?: number;
  bottomInset?: number;
}

export const CommentComposer = forwardRef<TextInput, CommentComposerProps>(function CommentComposer(
  { target, itemId, currentCount = 0, bottomInset = 0 },
  ref,
) {
  const resolved: CommentTarget = target ?? { kind: 'deviation', deviationId: itemId ?? '' };
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const patch = useOverridesStore((state) => state.patchDeviation);
  const toast = useToast();
  const [text, setText] = useState('');

  const mutation = useMutation({
    mutationFn: (body: string) =>
      resolved.kind === 'deviation'
        ? api.comments.postOnDeviation(resolved.deviationId, body)
        : resolved.kind === 'profile'
          ? api.comments.postOnProfile(resolved.username, body)
          : api.comments.postOnStatus(resolved.statusId, body),
    onSuccess: () => {
      setText('');
      if (resolved.kind === 'deviation') {
        patch(resolved.deviationId, { comments: currentCount + 1 });
        void queryClient.invalidateQueries({ queryKey: deviationKeys.comments(resolved.deviationId) });
      } else {
        void queryClient.invalidateQueries({ queryKey: ['profile'] });
      }
      toast.show({ title: 'Comment posted', kind: 'success', icon: 'comment' });
    },
    onError: () => toast.show({ title: "Couldn't post your comment", kind: 'error' }),
  });

  const canSend = text.trim().length > 0 && !mutation.isPending;

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.bg.primary, borderTopColor: colors.divider.default, paddingBottom: space.sm + bottomInset },
      ]}
    >
      <TextInput
        ref={ref}
        value={text}
        onChangeText={setText}
        placeholder="Add a comment"
        placeholderTextColor={colors.text.tertiary}
        multiline
        maxLength={4000}
        style={[styles.input, { color: colors.text.primary, backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
      />
      {mutation.isPending ? (
        <ActivityIndicator color={colors.brand} />
      ) : (
        <IconButton
          name="forward"
          label="Send"
          tone={canSend ? 'brand' : 'tertiary'}
          disabled={!canSend}
          onPress={() => mutation.mutate(text.trim())}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    fontFamily,
    fontSize: 15,
  },
});
