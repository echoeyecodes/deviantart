import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme-context';
import { radius } from '../tokens/spacing';

export interface AvatarProps {
  uri: string | undefined;
  size?: number;
  /** Groups use a larger radius, matching the site. */
  shape?: 'square' | 'circle';
}

/** The CDN serves the same file at 100px under `avatars-big`. */
function avatarSource(uri: string, size: number): string {
  return size > 50 ? uri.replace('/avatars/', '/avatars-big/') : uri;
}

export function Avatar({ uri, size = 40, shape = 'square' }: AvatarProps) {
  const { colors } = useTheme();
  const borderRadius = shape === 'circle' ? size / 2 : radius.sm;
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius, backgroundColor: colors.bg.tertiary }]}>
      {uri ? (
        <Image
          source={{ uri: avatarSource(uri, size) }}
          style={{ width: size, height: size, borderRadius }}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={uri}
          transition={0}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
});
