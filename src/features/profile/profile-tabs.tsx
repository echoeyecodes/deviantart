import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';

export type ProfileTab = 'home' | 'gallery' | 'favourites' | 'posts' | 'comments' | 'subscriptions' | 'about';

const PROFILE_TABS: { key: ProfileTab; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'favourites', label: 'Favourites' },
  { key: 'posts', label: 'Posts' },
  { key: 'comments', label: 'Comments' },
  { key: 'subscriptions', label: 'Subscriptions' },
  { key: 'about', label: 'About' },
];

const PROFILE_TABS_HEIGHT = 52;

export interface ProfileTabsProps {
  active: ProfileTab;
  onChange(tab: ProfileTab): void;
}

/** Sticky tab strip with a sliding underline. */
export const ProfileTabs = memo(function ProfileTabs({ active, onChange }: ProfileTabsProps) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [layouts, setLayouts] = useState<Partial<Record<ProfileTab, { x: number; width: number }>>>({});
  const current = layouts[active];

  useEffect(() => {
    if (current) scrollRef.current?.scrollTo({ x: Math.max(0, current.x - space.gutter), animated: true });
  }, [current]);

  const onTabLayout = useCallback((key: ProfileTab, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setLayouts((previous) => (previous[key]?.x === x && previous[key]?.width === width ? previous : { ...previous, [key]: { x, width } }));
  }, []);

  return (
    <View style={[styles.bar, { backgroundColor: colors.bg.secondary, borderBottomColor: colors.divider.default }]}>
      <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {PROFILE_TABS.map((tab) => {
          const selected = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                void Haptics.selectionAsync();
                onChange(tab.key);
              }}
              onLayout={(event) => onTabLayout(tab.key, event)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={styles.tab}
              pressScale={1}
            >
              <Text variant="bodyLarge" weight={selected ? '700' : '400'} tone={selected ? 'primary' : 'secondary'}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
        {current ? (
          <Animated.View
            style={[
              styles.indicator,
              {
                backgroundColor: colors.brand,
                width: current.width,
                transform: [{ translateX: current.x }],
                transitionProperty: ['transform', 'width'],
                transitionDuration: '240ms',
                transitionTimingFunction: cubicBezier(0.77, 0, 0.175, 1),
              },
            ]}
          />
        ) : null}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { height: PROFILE_TABS_HEIGHT, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { paddingHorizontal: space.sm, alignItems: 'stretch' },
  tab: { paddingHorizontal: space.lg, justifyContent: 'center', height: PROFILE_TABS_HEIGHT },
  indicator: { position: 'absolute', bottom: 0, left: 0, height: 3, borderRadius: 2 },
});
