import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';

import { Icon } from '@/design/components/icon';
import { Sheet } from '@/design/sheet/sheet';
import { useSheet } from '@/design/sheet/sheet-host';

import { useAppearance, type Appearance } from './appearance-store';

const options: { value: Appearance; label: string; detail: string }[] = [
  { value: 'system', label: 'Match device', detail: 'Follows your system setting' },
  { value: 'dark', label: 'Dark', detail: "DeviantArt's default look" },
  { value: 'light', label: 'Light', detail: 'The site’s light theme' },
];

export function AppearanceSheet() {
  const { appearance, setAppearance } = useAppearance();
  return (
    <Sheet.Root>
      <Sheet.Header title="Appearance" />
      <Sheet.Group>
        {options.map((option, index) => (
          <Sheet.Item
            key={option.value}
            icon={index === 0 ? 'filter' : index === 1 ? 'eye' : 'sparkle'}
            label={option.label}
            detail={option.detail}
            keepOpen
            trailing={appearance === option.value ? <Icon name="check" size={18} tone="brand" /> : undefined}
            onPress={() => {
              void Haptics.selectionAsync();
              setAppearance(option.value);
            }}
          />
        ))}
      </Sheet.Group>
    </Sheet.Root>
  );
}

export function useAppearanceSheet() {
  const sheet = useSheet();
  return useCallback(() => sheet.present(() => <AppearanceSheet />), [sheet]);
}
