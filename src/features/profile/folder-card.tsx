import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { DeviationImage } from '@/features/deviations/deviation-image';

import type { FolderSummary } from './profile-queries';

export interface FolderCardProps {
  folder: FolderSummary;
  width: number;
  scale: number;
  onPress(): void;
  onLongPress?: () => void;
  onMenu?: () => void;
}

/** Folder card: cover plus three previews, name and count. */
export const FolderCard = memo(function FolderCard({ folder, width, scale, onPress, onLongPress, onMenu }: FolderCardProps) {
  const { colors } = useTheme();
  const [cover, ...rest] = folder.previews;
  const side = rest.slice(0, 3);
  const gap = 2;
  const sideWidth = Math.round(width * 0.32);
  const coverWidth = width - sideWidth - gap;
  const height = Math.round(width * 0.78);
  const sideHeight = Math.floor((height - gap * 2) / 3);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      pressScale={0.97}
      style={[styles.card, { width }]}
      accessibilityRole="button"
      accessibilityLabel={`${folder.name}, ${folder.size ?? 0} items`}
    >
      <View style={[styles.mosaic, { height, backgroundColor: colors.bg.secondary }]}>
        {cover ? (
          <View style={[styles.row, { gap }]}>
            <DeviationImage deviation={cover} width={side.length ? coverWidth : width} height={height} scale={scale} priority="low" />
            {side.length ? (
              <View style={{ gap }}>
                {side.map((deviation) => (
                  <DeviationImage
                    key={deviation.deviationid}
                    deviation={deviation}
                    width={sideWidth}
                    height={sideHeight}
                    scale={scale}
                    priority="low"
                  />
                ))}
                {Array.from({ length: 3 - side.length }).map((_, index) => (
                  <View key={index} style={{ width: sideWidth, height: sideHeight, backgroundColor: colors.bg.tertiary }} />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.empty}>
            <Icon name="collect" size={28} tone="tertiary" />
          </View>
        )}
        {onMenu ? (
          <Pressable
            onPress={onMenu}
            hitSlop={8}
            pressScale={0.9}
            style={[styles.menu, { backgroundColor: colors.overlay }]}
            accessibilityRole="button"
            accessibilityLabel="Folder options"
          >
            <Icon name="more" size={18} color="#fff" />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.caption}>
        <Text variant="bodyLarge" weight="700" numberOfLines={1}>
          {folder.name}
        </Text>
        <Text variant="small" tone="tertiary">
          {folder.size ?? 0} {folder.size === 1 ? 'item' : 'items'}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { gap: space.sm },
  mosaic: { borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  menu: {
    position: 'absolute',
    top: space.sm,
    right: space.sm,
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { gap: 1, paddingHorizontal: 2 },
});
