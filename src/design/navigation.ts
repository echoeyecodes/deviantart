import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

import { useTheme } from './theme-context';

/** Native stack header options themed from the current colours. */
type StackScreenOptions = Extract<ComponentProps<typeof Stack>['screenOptions'], object>;

export function useStackScreenOptions(): StackScreenOptions {
  const { colors } = useTheme();
  return {
    headerShadowVisible: false,
    headerTintColor: colors.text.primary,
    headerStyle: { backgroundColor: colors.bg.primary },
    headerTitleStyle: { color: colors.text.primary, fontWeight: '700' },
    headerLargeTitleStyle: { color: colors.text.primary },
    headerLargeStyle: { backgroundColor: colors.bg.primary },
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.bg.primary },
    animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default',
  };
}
