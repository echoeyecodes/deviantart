import type { PropsWithChildren } from 'react';
import { StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { fontFamily } from '@/design/tokens/typography';

/** Form controls shared by the composers and settings screens. */
export function Field({ label, hint, children }: PropsWithChildren<{ label: string; hint?: string }>) {
  return (
    <View style={styles.field}>
      <Text variant="small" tone="secondary" weight="600">
        {label}
      </Text>
      {children}
      {hint ? (
        <Text variant="caption" tone="tertiary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function Input({ style, multiline, ...rest }: TextInputProps) {
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.text.tertiary}
      multiline={multiline}
      {...rest}
      style={[
        styles.input,
        multiline && styles.multiline,
        { color: colors.text.primary, backgroundColor: colors.bg.secondary, borderColor: colors.stroke.default },
        style,
      ]}
    />
  );
}

export function ToggleRow({
  label,
  detail,
  value,
  onValueChange,
}: {
  label: string;
  detail?: string;
  value: boolean;
  onValueChange(next: boolean): void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.toggle}>
      <View style={styles.toggleText}>
        <Text variant="bodyLarge">{label}</Text>
        {detail ? (
          <Text variant="small" tone="tertiary">
            {detail}
          </Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.brand }} />
    </View>
  );
}

export function ChoiceRow<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange(next: T): void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.choices}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            style={[styles.choice, { backgroundColor: colors.bg.secondary, borderColor: active ? colors.brand : colors.stroke.default }]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <Text variant="body" tone={active ? 'brand' : 'primary'} weight={active ? '600' : '400'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Comma or space separated tags to a normalised list. */
export function parseTags(input: string): string[] {
  return [
    ...new Set(
      input
        .split(/[\s,]+/)
        .map((tag) => tag.replace(/^#/, '').trim())
        .filter(Boolean),
    ),
  ].slice(0, 30);
}

const styles = StyleSheet.create({
  field: { gap: space.sm },
  input: {
    minHeight: 44,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    fontFamily,
    fontSize: 16,
  },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  toggleText: { flex: 1, gap: 2 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { paddingHorizontal: space.md, height: 36, justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1 },
});
