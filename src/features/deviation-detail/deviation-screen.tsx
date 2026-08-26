import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions, type TextInput } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/design/components/avatar';
import { Divider } from '@/design/components/divider';
import { Icon } from '@/design/components/icon';
import { IconButton } from '@/design/components/icon-button';
import { Pressable } from '@/design/components/pressable';
import { Skeleton } from '@/design/components/skeleton';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { CommentComposer } from '@/features/comments/comment-composer';
import { CommentRow } from '@/features/comments/comment-row';
import { commentsQuery } from '@/features/comments/comment-queries';
import { useDeviationActions } from '@/features/deviations/deviation-actions';
import { DeviationImage } from '@/features/deviations/deviation-image';
import { useOpenLightbox, useOpenProfile, type FeedPosition } from '@/features/deviations/deviation-navigation';
import { useDownload } from '@/features/deviations/download';
import { deviationMetadataQuery, deviationQuery, moreLikeThisQuery } from '@/features/deviations/deviation-queries';
import { DeviationThumb } from '@/features/deviations/deviation-thumb';
import { useCollectionPicker } from '@/features/deviations/collection-picker-sheet';
import { FaveButton } from '@/features/deviations/fave-button';
import { useFave } from '@/features/deviations/fave-mutation';
import { useDeviationOverride } from '@/features/deviations/overrides-store';
import { deviationKeys } from '@/features/deviations/query-keys';
import { WatchButton } from '@/features/users/watch-button';
import { formatCount, formatDate } from '@/lib/format';
import { hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';
import { usePullRefresh } from '@/lib/use-pull-refresh';

import { RichText } from './rich-text';

export interface DeviationScreenProps {
  deviationId: string;
  /** Position in the originating feed, forwarded to the lightbox. */
  position?: FeedPosition;
  /** Neighbouring pages mount but hold their requests until shown. */
  active?: boolean;
}

const THUMB = 116;
const COMPOSER_HEIGHT = 64;

function dedupe(items: Deviation[]): Deviation[] {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(item.deviationid) && seen.add(item.deviationid));
}
const SECTION_FADE = FadeIn.duration(220);

export function DeviationScreen({ deviationId, position, active = true }: DeviationScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { width, scale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [revealed, setRevealed] = useState(false);
  const openLightbox = useOpenLightbox();
  const composerRef = useRef<TextInput>(null);

  const summary = queryClient.getQueryData<Deviation>(deviationKeys.summary(deviationId));
  const detail = useQuery({ ...deviationQuery(deviationId), enabled: active && !summary?.author });
  const deviation: Deviation | undefined = detail.data ?? summary;
  const metadata = useQuery({ ...deviationMetadataQuery(deviationId), enabled: active });
  const related = useQuery({ ...moreLikeThisQuery(deviationId), enabled: active });
  const comments = useInfiniteQuery({ ...commentsQuery(deviationId), enabled: active && Boolean(deviation) });
  const commentItems = useMemo(() => comments.data?.pages.flatMap((page) => page.thread) ?? [], [comments.data]);
  const commentTotal = comments.data?.pages[0]?.total ?? deviation?.stats?.comments;

  const onImagePress = useCallback(() => {
    if (deviation?.is_mature && !revealed) {
      setRevealed(true);
      return;
    }
    if (deviation) openLightbox(deviation, position);
  }, [deviation, openLightbox, position, revealed]);
  const refreshAll = useCallback(
    () => Promise.all([detail.refetch(), metadata.refetch(), related.refetch(), comments.refetch()]),
    [comments, detail, metadata, related],
  );
  const pull = usePullRefresh(refreshAll);

  if (!deviation) {
    return (
      <ScrollView>
        <Stack.Screen options={{ title: '' }} />
        {detail.isError ? (
          <Text tone="error" style={styles.padded}>
            {detail.error.message}
          </Text>
        ) : (
          <View style={styles.padded}>
            <Skeleton aspectRatio={1} />
          </View>
        )}
      </ScrollView>
    );
  }

  const imageWidth = width - space.gutter * 2;
  const relatedItems = dedupe([...(related.data?.more_from_artist ?? []), ...(related.data?.more_from_da ?? [])])
    .filter((item) => item.deviationid !== deviationId)
    .slice(0, 12);
  const tags = metadata.data?.tags ?? [];

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: '' }} />
      <KeyboardAwareScrollView
        bottomOffset={COMPOSER_HEIGHT + insets.bottom}
        contentContainerStyle={{ paddingBottom: COMPOSER_HEIGHT + insets.bottom }}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
      >
        <AuthorRow deviation={deviation} />
        {hasImage(deviation) ? (
          <Pressable
            onPress={onImagePress}
            pressScale={1}
            style={styles.imageWrap}
            accessibilityRole="imagebutton"
            accessibilityLabel="View full size"
          >
            <DeviationImage
              deviation={deviation}
              width={imageWidth}
              scale={scale}
              contentFit="contain"
              revealed={revealed}
              priority="high"
            />
          </Pressable>
        ) : null}

        <ActionRow deviation={deviation} onComment={() => composerRef.current?.focus()} />

        <View style={styles.titleBlock}>
          <Text variant="heading">{deviation.title ?? 'Untitled'}</Text>
          <StatsRow deviation={deviation} views={metadata.data?.stats?.views} comments={commentTotal} />
        </View>
        <Divider inset={space.gutter} />

        {!hasImage(deviation) && deviation.text_content ? (
          <View style={styles.padded}>
            <RichText content={deviation.text_content} />
          </View>
        ) : null}

        {metadata.isPending ? <ActivityIndicator color={colors.brand} style={styles.padded} /> : null}

        {metadata.data ? (
          <Animated.View entering={SECTION_FADE}>
            {tags.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags}>
                {tags.map((tag) => (
                  <Pressable
                    key={tag.tag_name}
                    onPress={() => router.push({ pathname: '/tag/[tag]', params: { tag: tag.tag_name } })}
                    style={[styles.tag, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default }]}
                  >
                    <Text variant="bodyLarge">{tag.tag_name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {metadata.data.description ? (
              <View style={styles.padded}>
                <RichText html={metadata.data.description} />
              </View>
            ) : null}
          </Animated.View>
        ) : null}

        {relatedItems.length > 0 ? (
          <Animated.View entering={SECTION_FADE}>
            <Text variant="title" style={styles.sectionTitle}>
              More like this
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.related}>
              {relatedItems.map((item) => (
                <DeviationThumb key={item.deviationid} deviation={item} size={THUMB} />
              ))}
            </ScrollView>
          </Animated.View>
        ) : null}

        <Text variant="title" style={styles.sectionTitle}>
          Comments {formatCount(commentTotal)}
        </Text>
        {commentItems.map((comment) => (
          <CommentRow key={comment.commentid} comment={comment} />
        ))}
        {comments.hasNextPage ? (
          <Pressable onPress={() => void comments.fetchNextPage()} style={styles.padded}>
            <Text tone="brand" weight="700">
              {comments.isFetchingNextPage ? 'Loading…' : 'Load more comments'}
            </Text>
          </Pressable>
        ) : null}
      </KeyboardAwareScrollView>
      {deviation.allows_comments !== false ? (
        <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }} style={styles.composer}>
          <CommentComposer ref={composerRef} itemId={deviationId} currentCount={commentTotal ?? 0} bottomInset={insets.bottom} />
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}

function AuthorRow({ deviation }: { deviation: Deviation }) {
  const openProfile = useOpenProfile();
  const author = deviation.author;
  if (!author) return null;
  return (
    <View style={styles.authorRow}>
      <Pressable onPress={() => openProfile(author.username)} style={styles.author} pressScale={0.97}>
        <Avatar uri={author.usericon} size={44} />
        <View style={styles.authorText}>
          <Text variant="bodyLarge" weight="700" numberOfLines={1}>
            {author.username}
          </Text>
          <Text variant="small" tone="secondary">
            {formatDate(deviation.published_time)}
          </Text>
        </View>
      </Pressable>
      <WatchButton username={author.username} isWatching={author.is_watching} size="sm" />
    </View>
  );
}

function ActionRow({ deviation, onComment }: { deviation: Deviation; onComment(): void }) {
  const openActions = useDeviationActions(deviation);
  const openCollections = useCollectionPicker(deviation);
  const download = useDownload(deviation);
  return (
    <View style={styles.actions}>
      <FaveButton deviation={deviation} size={28} showCount={false} onLongPress={openCollections} />
      <IconButton name="collect" label="Add to collection" size={26} onPress={openCollections} />
      {deviation.allows_comments !== false ? (
        <IconButton name="comment" label="Write a comment" size={26} onPress={onComment} />
      ) : (
        <Icon name="comment" size={26} tone="tertiary" />
      )}
      <View style={styles.spacer} />
      {hasImage(deviation) ? (
        <IconButton name="download" label="Save to Photos" size={26} disabled={download.isPending} onPress={() => download.mutate()} />
      ) : null}
      <IconButton name="more" label="More" size={26} onPress={openActions} />
    </View>
  );
}

function StatsRow({ deviation, views, comments }: { deviation: Deviation; views: number | undefined; comments: number | undefined }) {
  const override = useDeviationOverride(deviation.deviationid);
  const fave = useFave(deviation);
  const router = useRouter();
  return (
    <View style={styles.stats}>
      <Pressable
        onPress={() => router.push({ pathname: '/who-faved/[id]', params: { id: deviation.deviationid } })}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="See who favourited this"
      >
        <Stat icon="fave" value={fave.favourites} />
      </Pressable>
      <Stat icon="comment" value={override?.comments ?? comments ?? 0} />
      {views !== undefined ? <Stat icon="eye" value={views} /> : null}
    </View>
  );
}

function Stat({ icon, value }: { icon: 'fave' | 'comment' | 'eye'; value: number }) {
  return (
    <View style={styles.stat}>
      <Icon name={icon} size={20} tone="secondary" />
      <Text variant="bodyLarge" tone="secondary">
        {formatCount(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.gutter,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  authorText: { flex: 1, justifyContent: 'center', gap: 2 },
  imageWrap: { alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: space.sm },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, paddingVertical: space.md, gap: space.xl },
  spacer: { flex: 1 },
  titleBlock: { paddingHorizontal: space.gutter, paddingBottom: space.lg, gap: space.md },
  stats: { flexDirection: 'row', gap: space.xl },
  stat: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  padded: { paddingHorizontal: space.gutter, paddingVertical: space.lg },
  tags: { paddingHorizontal: space.gutter, paddingTop: space.xl, gap: space.sm },
  tag: { paddingHorizontal: space.lg, height: 44, justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1 },
  sectionTitle: { paddingHorizontal: space.gutter, paddingTop: space.xl, paddingBottom: space.md },
  related: { paddingHorizontal: space.gutter, gap: space.md },
  composer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
