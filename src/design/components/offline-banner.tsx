import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsOnline } from '@/lib/connectivity';

import { useTheme } from '../theme-context';
import { space } from '../tokens/spacing';
import { Icon } from './icon';
import { Text } from './text';

/** Shown under the status bar while offline. */
export function OfflineBanner() {
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  if (online) return null;
  return (
    <View style={styles.layer} pointerEvents="none">
      <Animated.View
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(160)}
        style={[styles.banner, { top: insets.top + space.xs, backgroundColor: colors.bg.elevated, borderColor: colors.stroke.subtle }]}
      >
        <Icon name="close" size={14} tone="secondary" />
        <Text variant="small" tone="secondary">
          {"You're offline — showing saved content"}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  banner: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
