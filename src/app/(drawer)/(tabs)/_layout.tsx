import type { AndroidSymbol } from 'expo-symbols';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';

import { useTheme } from '@/design/theme-context';

const md = (name: string) => name as AndroidSymbol;

export default function TabsLayout() {
  const { colors } = useTheme();
  const content = { backgroundColor: colors.bg.primary };
  return (
    <NativeTabs
      tintColor={colors.brand}
      iconColor={{ default: colors.text.tertiary, selected: colors.brand }}
      labelStyle={{ default: { color: colors.text.tertiary, fontWeight: '500' }, selected: { color: colors.brand, fontWeight: '600' } }}
      backgroundColor={Platform.OS === 'android' ? colors.bg.secondary : undefined}
      indicatorColor={colors.bg.tertiary}
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="(home)" contentStyle={content}>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md={md('home')} />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" role="search" contentStyle={content}>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md={md('search')} />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="notifications" contentStyle={content}>
        <NativeTabs.Trigger.Icon sf={{ default: 'bell', selected: 'bell.fill' }} md={md('notifications')} />
        <NativeTabs.Trigger.Label>Watch</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me" contentStyle={content}>
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md={md('person')} />
        <NativeTabs.Trigger.Label>You</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
