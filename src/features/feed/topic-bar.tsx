import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';

import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';

export const TOPIC_BAR_HEIGHT = 68;

export interface TopicBarItem {
  key: string;
  label: string;
}

export interface TopicBarProps {
  items: TopicBarItem[];
  selectedIndex: number;
  onSelect(index: number): void;
}

/** Topic chips under the header, following the pager. */
export const TopicBar = memo(function TopicBar({ items, selectedIndex, onSelect }: TopicBarProps) {
  const scrollRef = useRef<ScrollView>(null);
  const layouts = useRef<Record<number, { x: number; width: number }>>({});

  useEffect(() => {
    const layout = layouts.current[selectedIndex];
    if (!layout) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, layout.x - space.gutter), animated: true });
  }, [selectedIndex]);

  const onChipLayout = useCallback((index: number, event: LayoutChangeEvent) => {
    layouts.current[index] = { x: event.nativeEvent.layout.x, width: event.nativeEvent.layout.width };
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.bar}
      keyboardShouldPersistTaps="handled"
    >
      {items.map((item, index) => (
        <TopicChip
          key={item.key}
          index={index}
          label={item.label}
          active={index === selectedIndex}
          onSelect={onSelect}
          onLayout={onChipLayout}
        />
      ))}
    </ScrollView>
  );
});

interface TopicChipProps {
  index: number;
  label: string;
  active: boolean;
  onSelect(index: number): void;
  onLayout(index: number, event: LayoutChangeEvent): void;
}

const TopicChip = memo(function TopicChip({ index, label, active, onSelect, onLayout }: TopicChipProps) {
  const { colors } = useTheme();
  const onPress = useCallback(() => {
    void Haptics.selectionAsync();
    onSelect(index);
  }, [index, onSelect]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      pressScale={0.96}
      onLayout={(event) => onLayout(index, event)}
    >
      <Animated.View
        style={[styles.chip, { backgroundColor: colors.bg.secondary, borderColor: active ? colors.brand : colors.stroke.default }]}
      >
        <Text variant="bodyLarge" weight="500" tone={active ? 'brand' : 'primary'}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bar: { height: TOPIC_BAR_HEIGHT },
  row: { paddingHorizontal: space.gutter, paddingVertical: space.md, gap: space.sm, alignItems: 'center' },
  chip: {
    height: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    transitionProperty: 'borderColor',
    transitionDuration: '200ms',
  },
});
