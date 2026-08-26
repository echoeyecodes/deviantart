import { StyleSheet, View } from 'react-native';

import { space } from '../tokens/spacing';
import { Button } from './button';
import { Text } from './text';

export interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <Text variant="title" align="center">
        {title}
      </Text>
      {message ? (
        <Text tone="secondary" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button.Root variant="secondary" onPress={onAction}>
          <Button.Label>{actionLabel}</Button.Label>
        </Button.Root>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xxxl, alignItems: 'center', gap: space.md },
});
