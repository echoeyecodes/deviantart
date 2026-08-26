import { forwardRef, useCallback, type ComponentProps } from 'react';
import { Pressable as NativePressable, type GestureResponderEvent, type StyleProp, type View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);

export interface PressableProps extends Omit<ComponentProps<typeof NativePressable>, 'style'> {
  /** Scale while pressed; `1` disables the effect. */
  pressScale?: number;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Pressable with Reanimated scale feedback. */
export const Pressable = forwardRef<View, PressableProps>(function Pressable(
  { pressScale = 0.97, haptic = false, onPressIn, onPressOut, onPress, style, ...rest },
  ref,
) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      scale.value = withTiming(pressScale, { duration: 90 });
      onPressIn?.(event);
    },
    [onPressIn, pressScale, scale],
  );
  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      scale.value = withTiming(1, { duration: 160 });
      onPressOut?.(event);
    },
    [onPressOut, scale],
  );
  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress?.(event);
    },
    [haptic, onPress],
  );

  return (
    <AnimatedPressable
      ref={ref}
      {...rest}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[animatedStyle, style]}
    />
  );
});
