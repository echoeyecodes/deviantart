import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { memo, useRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Avatar } from '@/design/components/avatar';
import { CoreBadge } from '@/design/components/core-badge';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { DeviationImage } from '@/features/deviations/deviation-image';
import { useOpenDeviation, useOpenProfile } from '@/features/deviations/deviation-navigation';
import { api } from '@/features/session/api';
import { useToast } from '@/design/toast/toast-host';
import { Icon } from '@/design/components/icon';
import { formatRelative } from '@/lib/format';
import { stripHtml } from '@/lib/html';
import { hasImage } from '@/sdk/media';
import type { Deviation, Message } from '@/sdk/types';

const THUMB = 64;

interface Described {
  verb: string;
  target: string | undefined;
  body: string | undefined;
  deviation: Deviation | undefined;
}

/** Turns a message into a sentence from the objects it carries. */
function describeMessage(message: Message): Described {
  const count = message.stack_count ?? 1;
  const many = count > 1;
  const deviation = message.deviation ?? message.subject?.deviation;
  const title = deviation?.title ?? message.subject?.status?.text_content?.excerpt;
  const comment = message.comment ?? message.subject?.comment;
  const type = message.type.toLowerCase();

  if (comment && type.includes('reply'))
    return {
      verb: many ? `replied ${count} times` : 'replied to your comment',
      target: title,
      body: comment.text_content?.excerpt ?? stripHtml(comment.body),
      deviation,
    };
  if (comment)
    return {
      verb: many ? `left ${count} comments` : 'commented',
      target: title,
      body: comment.text_content?.excerpt ?? stripHtml(comment.body),
      deviation,
    };
  if (type.includes('mention')) return { verb: 'mentioned you', target: title, body: stripHtml(message.html), deviation };
  if (message.collection || message.subject?.collection)
    return {
      verb: 'added your work to a collection',
      target: (message.collection ?? message.subject?.collection)?.name,
      body: undefined,
      deviation,
    };
  if (deviation && (type.includes('fav') || type.includes('collect')))
    return { verb: many ? `favourited ${count} of your deviations` : 'favourited', target: title, body: undefined, deviation };
  if (deviation && type.includes('watch'))
    return { verb: many ? `posted ${count} deviations` : 'posted', target: title, body: undefined, deviation };
  if (deviation) return { verb: many ? `${count} updates on` : 'activity on', target: title, body: undefined, deviation };
  if (message.subject?.status ?? message.status)
    return {
      verb: 'posted a status',
      target: undefined,
      body: (message.status ?? message.subject?.status)?.text_content?.excerpt,
      deviation: undefined,
    };
  if (message.profile ?? message.subject?.profile)
    return { verb: 'started watching you', target: undefined, body: undefined, deviation: undefined };
  return { verb: stripHtml(message.html) || 'sent you a notification', target: undefined, body: undefined, deviation: undefined };
}

export const NotificationRow = memo(function NotificationRow({ message, standalone = false }: { message: Message; standalone?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const swipeRef = useRef<SwipeableMethods>(null);
  const remove = useMutation({
    mutationFn: () => api.messages.delete(message.stackid ? { stackId: message.stackid } : { messageId: message.messageid }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.show({ title: 'Notification removed', kind: 'success' });
    },
    onError: (error) => {
      swipeRef.current?.close();
      toast.show({ title: "Couldn't remove it", message: error.message, kind: 'error' });
    },
  });
  const { scale } = useWindowDimensions();
  const openDeviation = useOpenDeviation();
  const openProfile = useOpenProfile();
  const described = describeMessage(message);
  const originator = message.originator;

  const stacked = !standalone && (message.stack_count ?? 1) > 1 && Boolean(message.stackid);
  const open = () => {
    if (stacked) {
      router.push({
        pathname: '/notifications-stack/[id]',
        params: {
          id: message.stackid ?? '',
          kind: message.type.toLowerCase().includes('mention') ? 'mentions' : 'feedback',
          title: originator ? `${originator.username} · ${message.stack_count}` : 'Stack',
        },
      });
      return;
    }
    if (described.deviation) openDeviation(described.deviation);
    else if (originator) openProfile(originator.username);
  };

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={64}
      overshootRight={false}
      renderRightActions={() => (
        <View style={[styles.deleteAction, { backgroundColor: colors.error }]}>
          <Icon name="close" size={22} color="#fff" />
          <Text variant="small" weight="700" style={styles.deleteLabel}>
            Remove
          </Text>
        </View>
      )}
      onSwipeableOpen={(direction) => {
        if (direction === 'right') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          remove.mutate();
        }
      }}
    >
      <Pressable
        onPress={open}
        style={[styles.row, { backgroundColor: message.is_new ? colors.bg.secondary : colors.bg.primary }]}
        pressScale={0.99}
      >
        {originator ? (
          <Pressable onPress={() => openProfile(originator.username)} pressScale={0.95}>
            <Avatar uri={originator.usericon} size={44} />
          </Pressable>
        ) : (
          <View style={styles.avatarGap} />
        )}
        <View style={styles.text}>
          <Text variant="bodyLarge" numberOfLines={3}>
            {originator ? (
              <Text variant="bodyLarge" weight="700">
                {originator.username}{' '}
              </Text>
            ) : null}
            {described.verb}
            {described.target ? (
              <Text variant="bodyLarge" weight="600">
                {' '}
                {described.target}
              </Text>
            ) : null}
          </Text>
          {described.body ? (
            <Text variant="body" tone="secondary" numberOfLines={2}>
              {described.body}
            </Text>
          ) : null}
          <View style={styles.meta}>
            {originator ? <CoreBadge type={originator.type} /> : null}
            <Text variant="small" tone="tertiary">
              {formatRelative(message.ts)}
            </Text>
            {message.is_new ? <View style={[styles.dot, { backgroundColor: colors.brand }]} /> : null}
          </View>
        </View>
        {described.deviation && hasImage(described.deviation) ? (
          <DeviationImage
            deviation={described.deviation}
            width={THUMB}
            height={THUMB}
            scale={scale}
            borderRadius={radius.sm}
            priority="low"
          />
        ) : null}
      </Pressable>
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.gutter, paddingVertical: space.md },
  avatarGap: { width: 44 },
  text: { flex: 1, gap: space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  deleteAction: { width: 96, alignItems: 'center', justifyContent: 'center', gap: 2 },
  deleteLabel: { color: '#fff' },
});
