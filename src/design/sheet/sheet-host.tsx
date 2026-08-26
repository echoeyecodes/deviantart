import * as Haptics from 'expo-haptics';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import { BackHandler, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '../theme-context';
import { radius, space } from '../tokens/spacing';

type Render = (controls: SheetControls) => ReactNode;

export interface SheetControls {
  dismiss(): void;
}

interface SheetApi {
  /** Presents a sheet; presenting again replaces the current one. */
  present(render: Render): void;
  dismiss(): void;
}

const SheetApiContext = createContext<SheetApi | undefined>(undefined);
const SheetControlsContext = createContext<SheetControls>({ dismiss: () => undefined });

export function useSheet(): SheetApi {
  const api = useContext(SheetApiContext);
  if (!api) throw new Error('useSheet must be used inside SheetHost');
  return api;
}

/** Controls for the sheet the caller is rendered in. */
export function useSheetControls(): SheetControls {
  return useContext(SheetControlsContext);
}

interface Request {
  id: number;
  render: Render;
}

let nextId = 1;

/** Hosts the app's single sheet above the navigation tree. */
export function SheetHost({ children }: PropsWithChildren) {
  const [request, setRequest] = useState<Request | null>(null);
  const dismissRef = useRef<() => void>(() => undefined);

  const api = useMemo<SheetApi>(
    () => ({
      present: (render) => setRequest({ id: nextId++, render }),
      dismiss: () => dismissRef.current(),
    }),
    [],
  );

  return (
    <SheetApiContext.Provider value={api}>
      {children}
      {request ? (
        <SheetOverlay
          key={request.id}
          render={request.render}
          registerDismiss={(fn) => {
            dismissRef.current = fn;
          }}
          onClosed={() => setRequest((current) => (current?.id === request.id ? null : current))}
        />
      ) : null}
    </SheetApiContext.Provider>
  );
}

const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);
const SPRING = { duration: 320, dampingRatio: 0.85, reduceMotion: ReduceMotion.System };

function project(velocity: number, decelerationRate = 0.998): number {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  'worklet';
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

interface OverlayProps {
  render: Render;
  registerDismiss(fn: () => void): void;
  onClosed(): void;
}

function SheetOverlay({ render, registerDismiss, onClosed }: OverlayProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const height = useSharedValue(windowHeight);
  const translateY = useSharedValue(windowHeight);
  const dragStart = useSharedValue(0);
  const measured = useSharedValue(false);
  const keyboard = useReanimatedKeyboardAnimation();

  const finishClose = useCallback(() => onClosed(), [onClosed]);

  const close = useCallback(() => {
    translateY.set(
      withTiming(
        height.get() + insets.bottom + space.sm,
        { duration: 240, easing: EASE_SHEET, reduceMotion: ReduceMotion.System },
        (finished) => {
          if (finished) scheduleOnRN(finishClose);
        },
      ),
    );
  }, [finishClose, height, insets.bottom, translateY]);

  useEffect(() => registerDismiss(close), [close, registerDismiss]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close]);

  const onLayout = useCallback(
    (event: { nativeEvent: { layout: { height: number } } }) => {
      const next = event.nativeEvent.layout.height;
      height.set(next);
      if (!measured.get()) {
        measured.set(true);
        translateY.set(next + insets.bottom + space.sm);
        translateY.set(withTiming(0, { duration: 360, easing: EASE_SHEET, reduceMotion: ReduceMotion.System }));
      }
    },
    [height, insets.bottom, measured, translateY],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-8, 8])
        .onStart(() => {
          dragStart.set(translateY.get());
        })
        .onUpdate((event) => {
          const next = dragStart.get() + event.translationY;
          translateY.set(next >= 0 ? next : rubberband(next, height.get()));
        })
        .onEnd((event) => {
          const projected = translateY.get() + project(event.velocityY);
          const full = height.get() + insets.bottom + space.sm;
          if (projected > height.get() * 0.35) {
            translateY.set(
              withSpring(full, { ...SPRING, dampingRatio: 1, velocity: event.velocityY, overshootClamping: true }, (finished) => {
                if (finished) scheduleOnRN(finishClose);
              }),
            );
          } else {
            translateY.set(withSpring(0, { ...SPRING, velocity: event.velocityY }));
            scheduleOnRN(Haptics.impactAsync, Haptics.ImpactFeedbackStyle.Light);
          }
        }),
    [dragStart, finishClose, height, insets.bottom, translateY],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() + Math.min(0, keyboard.height.get() + insets.bottom) }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.get(), [0, height.get()], [1, 0], Extrapolation.CLAMP),
  }));

  const controls = useMemo<SheetControls>(() => ({ dismiss: close }), [close]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Dismiss" />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          onLayout={onLayout}
          style={[
            styles.sheet,
            { bottom: insets.bottom + space.sm, backgroundColor: colors.bg.elevated, borderColor: colors.stroke.subtle },
            sheetStyle,
          ]}
        >
          <View style={styles.grabberRow}>
            <View style={[styles.grabber, { backgroundColor: colors.stroke.strong }]} />
          </View>
          <SheetControlsContext.Provider value={controls}>{render(controls)}</SheetControlsContext.Provider>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: space.sm,
    right: space.sm,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingBottom: space.sm,
    overflow: 'hidden',
  },
  grabberRow: { alignItems: 'center', paddingTop: space.sm, paddingBottom: space.xs },
  grabber: { width: 36, height: 5, borderRadius: radius.full },
});
