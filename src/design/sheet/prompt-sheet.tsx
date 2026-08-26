import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '../components/button';
import { Text } from '../components/text';
import { useTheme } from '../theme-context';
import { radius, space } from '../tokens/spacing';
import { fontFamily } from '../tokens/typography';
import { Sheet } from './sheet';
import { useSheet, useSheetControls } from './sheet-host';

export interface PromptOptions {
  title: string;
  message?: string;
  placeholder?: string;
  initialValue?: string;
  confirmLabel?: string;
  maxLength?: number;
  /** Resolve to close; throw to keep the sheet open with the error shown. */
  onSubmit(value: string): Promise<void> | void;
}

/** Sheet with one text field and a confirm action. */
export function PromptSheet({
  title,
  message,
  placeholder,
  initialValue = '',
  confirmLabel = 'Save',
  maxLength = 100,
  onSubmit,
}: PromptOptions) {
  const { colors } = useTheme();
  const { dismiss } = useSheetControls();
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const trimmed = value.trim();

  const submit = async () => {
    if (!trimmed || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit(trimmed);
      dismiss();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong');
      setBusy(false);
    }
  };

  return (
    <Sheet.Root>
      <Sheet.Header title={title} subtitle={message} />
      <View style={styles.body}>
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={colors.text.tertiary}
          autoFocus
          maxLength={maxLength}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          style={[
            styles.input,
            { color: colors.text.primary, backgroundColor: colors.bg.secondary, borderColor: error ? colors.error : colors.stroke.default },
          ]}
        />
        {error ? (
          <Text variant="small" tone="error">
            {error}
          </Text>
        ) : null}
        <Button.Root variant="brand" block disabled={!trimmed || busy} onPress={() => void submit()}>
          {busy ? <ActivityIndicator color={colors.onBrand} /> : <Button.Label>{confirmLabel}</Button.Label>}
        </Button.Root>
      </View>
    </Sheet.Root>
  );
}

export function usePromptSheet() {
  const sheet = useSheet();
  return useCallback((options: PromptOptions) => sheet.present(() => <PromptSheet {...options} />), [sheet]);
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.sm, paddingTop: space.xs, gap: space.md },
  input: { height: 48, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, fontFamily, fontSize: 16 },
});
