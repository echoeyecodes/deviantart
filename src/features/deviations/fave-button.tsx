import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { formatCount } from '@/lib/format';
import type { Deviation } from '@/sdk/types';

import { useFave } from './fave-mutation';

export interface FaveButtonProps {
  deviation: Pick<Deviation, 'deviationid' | 'is_favourited' | 'stats'>;
  size?: number;
  showCount?: boolean;
  /** Long-press opens the collection picker. */
  onLongPress?: () => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Favourite toggle with optimistic count. */
export const FaveButton = memo(function FaveButton({ deviation, size = 26, showCount = true, onLongPress }: FaveButtonProps) {
  const fave = useFave(deviation);
  const scale = useSharedValue(1);
  const starStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const onPressIn = () => {
    scale.set(withTiming(0.85, { duration: 80, easing: EASE_OUT }));
  };
  const onPress = () => {
    scale.set(withSequence(withTiming(1.28, { duration: 110, easing: EASE_OUT }), withSpring(1, { duration: 240, dampingRatio: 0.6 })));
    fave.toggle();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={styles.button}
      pressScale={1}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={fave.isFavourited ? 'Remove favourite' : 'Favourite'}
      accessibilityState={{ selected: fave.isFavourited }}
    >
      <Animated.View style={starStyle}>
        <Icon name={fave.isFavourited ? 'faveActive' : 'fave'} size={size} tone={fave.isFavourited ? 'brand' : 'primary'} />
      </Animated.View>
      {showCount ? <Text variant="bodyLarge">{formatCount(fave.favourites)}</Text> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
});
