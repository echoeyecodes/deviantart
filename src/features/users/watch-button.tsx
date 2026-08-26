import { Button, type ButtonSize } from '@/design/components/button';
import { Pressable } from '@/design/components/pressable';
import { Icon } from '@/design/components/icon';
import { Text } from '@/design/components/text';
import { StyleSheet } from 'react-native';

import { space } from '@/design/tokens/spacing';

import { useWatch } from './watch-mutation';

export interface WatchButtonProps {
  username: string;
  isWatching: boolean | undefined;
  /** `text` is the inline link style used on cards; `button` is the framed version. */
  appearance?: 'text' | 'button';
  size?: ButtonSize;
  block?: boolean;
}

export function WatchButton({ username, isWatching, appearance = 'button', size = 'md', block }: WatchButtonProps) {
  const watch = useWatch(username, isWatching);
  if (!watch.canWatch) return null;

  if (appearance === 'text') {
    return (
      <Pressable
        onPress={watch.toggle}
        style={styles.inline}
        accessibilityRole="button"
        accessibilityLabel={watch.isWatching ? 'Unwatch' : 'Watch'}
      >
        <Icon name={watch.isWatching ? 'check' : 'plus'} size={18} tone="brand" />
        <Text variant="bodyLarge" tone="brand" weight="700">
          {watch.isWatching ? 'Watching' : 'Watch'}
        </Text>
      </Pressable>
    );
  }

  return (
    <Button.Root variant={watch.isWatching ? 'secondary' : 'brand'} size={size} block={block} onPress={watch.toggle} haptic>
      <Button.Icon name={watch.isWatching ? 'check' : 'plus'} />
      <Button.Label>{watch.isWatching ? 'Watching' : 'Watch'}</Button.Label>
    </Button.Root>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.xs },
});
