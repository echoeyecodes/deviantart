import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { CoreBadge } from '@/design/components/core-badge';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { RichText } from '@/features/deviation-detail/rich-text';
import { useOpenProfile } from '@/features/deviations/deviation-navigation';
import { formatRelative } from '@/lib/format';
import type { Comment } from '@/sdk/types';

export const CommentRow = memo(function CommentRow({ comment }: { comment: Comment }) {
  const openProfile = useOpenProfile();
  return (
    <View style={styles.row}>
      <Pressable onPress={() => openProfile(comment.user.username)} pressScale={0.95}>
        <Avatar uri={comment.user.usericon} size={36} />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.meta}>
          <Text weight="700">{comment.user.username}</Text>
          <CoreBadge type={comment.user.type} />
          <Text variant="small" tone="tertiary">
            {formatRelative(comment.posted)}
          </Text>
        </View>
        {comment.body ? <RichText html={comment.body} /> : <RichText content={comment.text_content} />}
        {comment.replies > 0 ? (
          <Text variant="small" tone="secondary">
            {comment.replies} {comment.replies === 1 ? 'reply' : 'replies'}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.gutter, paddingVertical: space.md },
  body: { flex: 1, gap: space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
