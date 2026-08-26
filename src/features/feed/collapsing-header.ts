import { useCallback, useMemo } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Collapses `distance` points of header on scroll down, reveals on scroll up, and snaps when the scroll settles. Driven from the list's JS `onScroll`, which FlashList requires. */
export function useCollapsingHeader(distance: number, contentInsetTop = 0) {
  const offset = useSharedValue(0);
  const lastY = useSharedValue(0);

  const settle = useCallback(() => {
    offset.set(withTiming(offset.get() > distance / 2 ? distance : 0, { duration: 180, easing: EASE_OUT }));
  }, [distance, offset]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y + contentInsetTop;
      const dy = y - lastY.get();
      lastY.set(y);
      if (y <= 0) {
        offset.set(0);
        return;
      }
      offset.set(Math.min(distance, Math.max(0, offset.get() + dy)));
    },
    [contentInsetTop, distance, lastY, offset],
  );

  const onScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const velocity = event.nativeEvent.velocity?.y ?? 0;
      if (Math.abs(velocity) < 0.2) settle();
    },
    [settle],
  );

  const reveal = useCallback(() => {
    lastY.set(0);
    offset.set(withTiming(0, { duration: 200, easing: EASE_OUT }));
  }, [lastY, offset]);

  const headerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -offset.get() }] }));
  const collapsedPartStyle = useAnimatedStyle(() => ({ opacity: 1 - offset.get() / distance }));

  return useMemo(
    () => ({ onScroll, onScrollEndDrag, onMomentumScrollEnd: settle, reveal, headerStyle, collapsedPartStyle }),
    [collapsedPartStyle, headerStyle, onScroll, onScrollEndDrag, reveal, settle],
  );
}
