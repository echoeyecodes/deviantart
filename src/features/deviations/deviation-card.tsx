import { createContext, memo, useContext, type PropsWithChildren } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Avatar } from '@/design/components/avatar';
import { CoreBadge } from '@/design/components/core-badge';
import { Icon } from '@/design/components/icon';
import { IconButton } from '@/design/components/icon-button';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { WatchButton } from '@/features/users/watch-button';
import { formatCount } from '@/lib/format';
import { stripHtml } from '@/lib/html';
import { hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

import { useCollectionPicker } from './collection-picker-sheet';
import { useDeviationActions } from './deviation-actions';
import { DeviationImage } from './deviation-image';
import { FeedSourceContext, useOpenDeviation, useOpenLightbox, useOpenProfile } from './deviation-navigation';
import { FaveButton } from './fave-button';
import { useDeviationOverride } from './overrides-store';

interface CardContextValue {
  deviation: Deviation;
  index: number | undefined;
  width: number;
  scale: number;
}

const CardContext = createContext<CardContextValue | undefined>(undefined);

function useCard(): CardContextValue {
  const value = useContext(CardContext);
  if (!value) throw new Error('DeviationCard parts must be rendered inside DeviationCard.Root');
  return value;
}

export interface DeviationCardRootProps extends PropsWithChildren {
  deviation: Deviation;
  /** Position in the surrounding feed, for paging in the detail screen. */
  index?: number;
}

/** Compound feed card; parts read the deviation from `Root`'s context. */
function Root({ deviation, index, children }: DeviationCardRootProps) {
  const { width, scale } = useWindowDimensions();
  const { colors } = useTheme();
  return (
    <CardContext.Provider value={{ deviation, index, width, scale }}>
      <View style={[styles.card, { backgroundColor: colors.bg.primary }]}>{children}</View>
    </CardContext.Provider>
  );
}

function Header() {
  const { deviation, index } = useCard();
  const openProfile = useOpenProfile();
  const openDeviation = useOpenDeviation();
  const openActions = useDeviationActions(deviation);
  const author = deviation.author;
  return (
    <View style={styles.header}>
      {author ? (
        <Pressable
          onPress={() => openProfile(author.username)}
          pressScale={0.95}
          accessibilityRole="button"
          accessibilityLabel={author.username}
        >
          <Avatar uri={author.usericon} size={44} />
        </Pressable>
      ) : null}
      <Pressable onPress={() => openDeviation(deviation, index)} style={styles.headerText} pressScale={1}>
        <Text variant="title" numberOfLines={1}>
          {deviation.title ?? 'Untitled'}
        </Text>
        {author ? (
          <View style={styles.byline}>
            <Text variant="small" tone="secondary" numberOfLines={1} style={styles.bylineText}>
              By {author.username}
            </Text>
            <CoreBadge type={author.type} />
          </View>
        ) : null}
      </Pressable>
      {author ? <WatchButton username={author.username} isWatching={author.is_watching} appearance="text" /> : null}
      <IconButton name="more" label="More options" size={22} onPress={openActions} />
    </View>
  );
}

function Media() {
  const { deviation, index, width, scale } = useCard();
  const openDeviation = useOpenDeviation();
  const openActions = useDeviationActions(deviation);
  const { colors } = useTheme();

  if (!hasImage(deviation)) {
    const excerpt = deviation.text_content?.excerpt ?? stripHtml(deviation.excerpt);
    return (
      <Pressable
        onPress={() => openDeviation(deviation, index)}
        pressScale={0.99}
        style={[styles.textBody, { backgroundColor: colors.bg.secondary }]}
      >
        <Text variant="bodyLarge" numberOfLines={8}>
          {excerpt}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={() => openDeviation(deviation, index)} onLongPress={openActions} delayLongPress={350} pressScale={1}>
      <DeviationImage deviation={deviation} width={width} scale={scale} />
    </Pressable>
  );
}

function Actions() {
  const { deviation, index } = useCard();
  const override = useDeviationOverride(deviation.deviationid);
  const openDeviation = useOpenDeviation();
  const openLightbox = useOpenLightbox();
  const source = useContext(FeedSourceContext);
  const openActions = useDeviationActions(deviation);
  const openCollections = useCollectionPicker(deviation);
  const comments = override?.comments ?? deviation.stats?.comments ?? 0;
  return (
    <View style={styles.actions}>
      <FaveButton deviation={deviation} onLongPress={openCollections} />
      <Pressable
        onPress={() => openDeviation(deviation, index)}
        style={styles.stat}
        pressScale={0.9}
        accessibilityRole="button"
        accessibilityLabel="Comments"
      >
        <Icon name="comment" size={26} />
        <Text variant="bodyLarge">{formatCount(comments)}</Text>
      </Pressable>
      <View style={styles.spacer} />
      <IconButton
        name="zoom"
        label="View full size"
        size={24}
        onPress={() => openLightbox(deviation, source && index !== undefined ? { source, index } : undefined)}
      />
      <IconButton name="share" label="Share" size={24} onPress={openActions} />
      <IconButton name="collect" label="Add to collection" size={24} onPress={openCollections} />
    </View>
  );
}

export const DeviationCard = { Root, Header, Media, Actions };

/** Default feed card composition. */
export const FeedCard = memo(function FeedCard({ deviation, index }: { deviation: Deviation; index?: number }) {
  return (
    <DeviationCard.Root deviation={deviation} index={index}>
      <DeviationCard.Header />
      <DeviationCard.Media />
      <DeviationCard.Actions />
    </DeviationCard.Root>
  );
});

const styles = StyleSheet.create({
  card: { paddingBottom: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.gutter, paddingVertical: space.md },
  headerText: { flex: 1, gap: 2 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  bylineText: { flexShrink: 1 },
  textBody: { marginHorizontal: space.gutter, padding: space.lg, borderRadius: radius.md },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: space.md, gap: space.lg },
  stat: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  spacer: { flex: 1 },
});
