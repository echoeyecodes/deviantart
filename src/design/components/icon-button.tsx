import { StyleSheet } from 'react-native';

import { hitSlop } from '../tokens/spacing';
import { Icon, type IconProps } from './icon';
import { Pressable, type PressableProps } from './pressable';

export interface IconButtonProps extends Omit<PressableProps, 'children'> {
  name: IconProps['name'];
  size?: number;
  tone?: IconProps['tone'];
  color?: string;
  label: string;
}

export function IconButton({ name, size = 24, tone, color, label, style, ...rest }: IconButtonProps) {
  return (
    <Pressable
      {...rest}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={label}
      pressScale={0.9}
      style={[styles.button, style]}
    >
      <Icon name={name} size={size} tone={tone} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 6, alignItems: 'center', justifyContent: 'center' },
});
