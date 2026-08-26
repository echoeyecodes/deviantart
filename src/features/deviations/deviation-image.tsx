import { Image, type ImageContentFit } from 'expo-image';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/design/components/icon';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { useShowsMature } from '@/features/session/use-session';
import { aspectRatio, pickImage, smallestImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

export interface DeviationImageProps {
  deviation: Deviation;
  /** Layout width in points. */
  width: number;
  /** Fixed height; omit to keep the intrinsic aspect ratio. */
  height?: number;
  scale: number;
  contentFit?: ImageContentFit;
  borderRadius?: number;
  /** Hides the mature scrim. */
  revealed?: boolean;
  priority?: 'low' | 'normal' | 'high';
}

/** expo-image with the frame sized before load and the smallest thumb as placeholder. */
export const DeviationImage = memo(function DeviationImage({
  deviation,
  width,
  height,
  scale,
  contentFit = 'cover',
  borderRadius = 0,
  revealed = false,
  priority = 'normal',
}: DeviationImageProps) {
  const { colors } = useTheme();
  const showsMature = useShowsMature();
  const picked = useMemo(
    () => pickImage(deviation, height === undefined ? width : Math.max(width, height), scale),
    [deviation, width, height, scale],
  );
  const tiny = smallestImage(deviation);
  const placeholder = tiny && tiny.src !== picked?.src ? { uri: tiny.src } : undefined;
  const ratio = aspectRatio(deviation) ?? 1;
  const frameHeight = height ?? Math.round(width / ratio);
  const blurred = Boolean(deviation.is_mature) && !showsMature && !revealed;

  return (
    <View style={[styles.frame, { width, height: frameHeight, borderRadius, backgroundColor: colors.placeholder[1] }]}>
      {picked ? (
        <Image
          source={{ uri: picked.src }}
          placeholder={placeholder}
          placeholderContentFit={contentFit}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          recyclingKey={deviation.deviationid}
          cachePolicy="memory-disk"
          priority={priority}
          transition={{ duration: 180, effect: 'cross-dissolve' }}
          blurRadius={blurred ? 24 : 0}
          accessibilityLabel={deviation.title}
        />
      ) : null}
      {blurred ? (
        <View style={[StyleSheet.absoluteFill, styles.scrim, { backgroundColor: colors.overlay }]}>
          <Icon name="lock" size={28} />
          <Text weight="700">Mature content</Text>
          <Text variant="small" tone="secondary">
            Tap to reveal
          </Text>
        </View>
      ) : null}
      {deviation.daily_deviation ? (
        <View style={[styles.badge, { backgroundColor: colors.bg.elevated }]}>
          <Icon name="sparkle" size={16} tone="brand" />
        </View>
      ) : null}
      {deviation.videos?.length ? (
        <View style={[styles.play, { backgroundColor: colors.overlay }]}>
          <Icon name="play" size={22} />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  scrim: { alignItems: 'center', justifyContent: 'center', gap: space.xs },
  badge: {
    position: 'absolute',
    top: space.md,
    left: space.md,
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.9,
  },
  play: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
});
