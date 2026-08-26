import { Stack, useRouter } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button } from '@/design/components/button';
import { useTheme } from '@/design/theme-context';
import { space } from '@/design/tokens/spacing';

export interface ComposerFrameProps extends PropsWithChildren {
  title: string;
  submitLabel: string;
  canSubmit: boolean;
  busy: boolean;
  onSubmit(): void;
}

/** Modal frame shared by the composers: Cancel header, keyboard-aware form, primary action. */
export function ComposerFrame({ title, submitLabel, canSubmit, busy, onSubmit, children }: ComposerFrameProps) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen
        options={{
          title,
          headerLeft: () => (
            <Button.Root variant="ghost" size="sm" onPress={() => router.back()}>
              <Button.Label>Cancel</Button.Label>
            </Button.Root>
          ),
        }}
      />
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        bottomOffset={24}
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="automatic"
      >
        {children}
        <Button.Root variant="brand" size="lg" block disabled={!canSubmit || busy} onPress={onSubmit} style={styles.submit}>
          {busy ? <ActivityIndicator color={colors.onBrand} /> : <Button.Label>{submitLabel}</Button.Label>}
        </Button.Root>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: space.gutter, gap: space.xl },
  submit: { marginTop: space.sm },
});
