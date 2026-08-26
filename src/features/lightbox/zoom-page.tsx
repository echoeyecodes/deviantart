import { Image } from 'expo-image';
import { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { aspectRatio, largestImage, pickImage, smallestImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

const MAX_SCALE = 4;
const SETTLE = { duration: 300, dampingRatio: 0.85 };

export interface ZoomPageProps {
  deviation: Deviation;
  /** Vertical drag distance, read by the host to fade and dismiss. */
  dismissY: SharedValue<number>;
  onDismiss(): void;
  onTap(): void;
  onZoomChange(zoomed: boolean): void;
}

function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

/** Lightbox page with pinch and double-tap zoom, bounded pan, and drag-to-dismiss. */
export const ZoomPage = memo(function ZoomPage({ deviation, dismissY, onDismiss, onTap, onZoomChange }: ZoomPageProps) {
  const { width, height, scale: dpr } = useWindowDimensions();
  const ratio = aspectRatio(deviation) ?? 1;
  const fitted = useMemo(() => {
    const w = width;
    const h = Math.min(height, Math.round(width / ratio));
    return h > height ? { w: Math.round(height * ratio), h: height } : { w, h };
  }, [height, ratio, width]);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const gesture = useMemo(() => {
    const bounds = (s: number) => {
      'worklet';
      return { x: Math.max(0, (fitted.w * s - width) / 2), y: Math.max(0, (fitted.h * s - height) / 2) };
    };
    const settle = () => {
      'worklet';
      const s = clamp(scale.get(), 1, MAX_SCALE);
      const b = bounds(s);
      scale.set(withSpring(s, SETTLE));
      tx.set(withSpring(clamp(tx.get(), -b.x, b.x), SETTLE));
      ty.set(withSpring(clamp(ty.get(), -b.y, b.y), SETTLE));
      savedScale.set(s);
      savedX.set(clamp(tx.get(), -b.x, b.x));
      savedY.set(clamp(ty.get(), -b.y, b.y));
      scheduleOnRN(onZoomChange, s > 1.01);
    };

    const pinch = Gesture.Pinch()
      .onUpdate((event) => {
        scale.set(clamp(savedScale.get() * event.scale, 0.7, MAX_SCALE * 1.3));
      })
      .onEnd(settle);

    const pan = Gesture.Pan()
      .onStart(() => {
        savedX.set(tx.get());
        savedY.set(ty.get());
      })
      .onUpdate((event) => {
        if (scale.get() > 1.01) {
          tx.set(savedX.get() + event.translationX);
          ty.set(savedY.get() + event.translationY);
        } else if (event.translationY > 0) {
          dismissY.set(event.translationY);
        }
      })
      .onEnd((event) => {
        if (scale.get() > 1.01) {
          settle();
          return;
        }
        if (dismissY.get() > 120 || event.velocityY > 900) {
          dismissY.set(withTiming(height, { duration: 220 }, (finished) => finished && scheduleOnRN(onDismiss)));
        } else {
          dismissY.set(withSpring(0, { ...SETTLE, velocity: event.velocityY }));
        }
      });

    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .onEnd((event, success) => {
        if (!success) return;
        if (scale.get() > 1.01) {
          scale.set(withSpring(1, SETTLE));
          tx.set(withSpring(0, SETTLE));
          ty.set(withSpring(0, SETTLE));
          savedScale.set(1);
          savedX.set(0);
          savedY.set(0);
          scheduleOnRN(onZoomChange, false);
          return;
        }
        const target = 2.5;
        const b = bounds(target);
        const nx = clamp((width / 2 - event.x) * (target - 1), -b.x, b.x);
        const ny = clamp((height / 2 - event.y) * (target - 1), -b.y, b.y);
        scale.set(withSpring(target, SETTLE));
        tx.set(withSpring(nx, SETTLE));
        ty.set(withSpring(ny, SETTLE));
        savedScale.set(target);
        savedX.set(nx);
        savedY.set(ny);
        scheduleOnRN(onZoomChange, true);
      });

    const singleTap = Gesture.Tap()
      .numberOfTaps(1)
      .onEnd((_event, success) => {
        if (success) scheduleOnRN(onTap);
      });

    return Gesture.Race(Gesture.Simultaneous(pinch, pan), Gesture.Exclusive(doubleTap, singleTap));
  }, [dismissY, fitted.h, fitted.w, height, onDismiss, onTap, onZoomChange, savedScale, savedX, savedY, scale, tx, ty, width]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() + (scale.get() > 1.01 ? 0 : dismissY.get()) }, { scale: scale.get() }],
  }));

  const full = largestImage(deviation);
  const placeholder = pickImage(deviation, width, dpr) ?? smallestImage(deviation);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={styles.page}>
        <Animated.View style={[{ width: fitted.w, height: fitted.h }, style]}>
          {full ? (
            <Image
              source={{ uri: full.src }}
              placeholder={placeholder && placeholder.src !== full.src ? { uri: placeholder.src } : undefined}
              placeholderContentFit="contain"
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              cachePolicy="memory-disk"
              priority="high"
              transition={{ duration: 160, effect: 'cross-dissolve' }}
              accessibilityLabel={deviation.title}
            />
          ) : null}
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
