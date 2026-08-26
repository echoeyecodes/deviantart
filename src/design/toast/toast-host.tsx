import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../components/icon';
import { Text } from '../components/text';
import { useTheme } from '../theme-context';
import { radius, space } from '../tokens/spacing';

export type ToastKind = 'info' | 'success' | 'error';

export interface ToastOptions {
  title: string;
  message?: string;
  kind?: ToastKind;
  icon?: IconName;
  /** Milliseconds before dismissal; defaults to 2400. */
  duration?: number;
}

interface ToastApi {
  show(options: ToastOptions): void;
}

const ToastContext = createContext<ToastApi | undefined>(undefined);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast must be used inside ToastHost');
  return api;
}

interface Active extends ToastOptions {
  id: number;
}

let nextId = 1;

/** Hosts the app's single toast. Showing again replaces the current one; swipe up dismisses. */
export function ToastHost({ children, onReady }: PropsWithChildren<{ onReady?: (api: ToastApi) => void }>) {
  const [active, setActive] = useState<Active | null>(null);
  const api = useMemo<ToastApi>(
    () => ({
      show: (options) => {
        const kind = options.kind ?? 'info';
        if (kind === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        else if (kind === 'error') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setActive({ ...options, kind, id: nextId++ });
      },
    }),
    [],
  );
  useEffect(() => onReady?.(api), [api, onReady]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      {active ? (
        <Toast key={active.id} toast={active} onDone={() => setActive((current) => (current?.id === active.id ? null : current))} />
      ) : null}
    </ToastContext.Provider>
  );
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const HIDDEN = -120;

const iconFor: Record<ToastKind, IconName> = { info: 'check', success: 'check', error: 'close' };

function Toast({ toast, onDone }: { toast: Active; onDone(): void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(HIDDEN);
  const opacity = useSharedValue(0);
  const dragStart = useSharedValue(0);

  const finish = useCallback(() => onDone(), [onDone]);

  const hide = useCallback(() => {
    translateY.set(
      withTiming(
        HIDDEN,
        { duration: 220, easing: EASE_OUT, reduceMotion: ReduceMotion.System },
        (finished) => finished && runOnJS(finish)(),
      ),
    );
    opacity.set(withTiming(0, { duration: 180, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
  }, [finish, opacity, translateY]);

  useEffect(() => {
    translateY.set(withSpring(0, { duration: 420, dampingRatio: 0.82, reduceMotion: ReduceMotion.System }));
    opacity.set(withTiming(1, { duration: 160, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
    const timer = setTimeout(hide, toast.duration ?? 2400);
    return () => clearTimeout(timer);
  }, [hide, opacity, toast.duration, translateY]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .onStart(() => {
          dragStart.set(translateY.get());
        })
        .onUpdate((event) => {
          const next = dragStart.get() + event.translationY;
          translateY.set(next < 0 ? next : next * 0.15);
        })
        .onEnd((event) => {
          if (translateY.get() < -24 || event.velocityY < -400) {
            translateY.set(withTiming(HIDDEN, { duration: 160, easing: EASE_OUT }, (finished) => finished && runOnJS(finish)()));
            opacity.set(withTiming(0, { duration: 140 }));
          } else {
            translateY.set(withSpring(0, { duration: 320, dampingRatio: 0.8, velocity: event.velocityY }));
          }
        }),
    [dragStart, finish, opacity, translateY],
  );

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }], opacity: opacity.get() }));
  const kind = toast.kind ?? 'info';
  const tint = kind === 'error' ? colors.error : kind === 'success' ? colors.brand : colors.text.secondary;

  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]} pointerEvents="box-none">
      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            { top: insets.top + space.sm, backgroundColor: colors.bg.elevated, borderColor: colors.stroke.subtle, shadowColor: '#000' },
            style,
          ]}
        >
          <Icon name={toast.icon ?? iconFor[kind]} size={20} color={tint} />
          <View style={styles.text}>
            <Text variant="body" weight="600" numberOfLines={1}>
              {toast.title}
            </Text>
            {toast.message ? (
              <Text variant="small" tone="secondary" numberOfLines={2}>
                {toast.message}
              </Text>
            ) : null}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { alignItems: 'center' },
  toast: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    maxWidth: 360,
    minWidth: 200,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  text: { flexShrink: 1, gap: 1 },
});
