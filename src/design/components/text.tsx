import { Text as NativeText, StyleSheet, type TextProps as NativeTextProps } from 'react-native';

import { useTheme } from '../theme-context';
import { fontFamily, typeScale, type TypeVariant } from '../tokens/typography';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'brand' | 'inverse' | 'error';

export interface TextProps extends NativeTextProps {
  variant?: TypeVariant;
  tone?: TextTone;
  weight?: '400' | '500' | '600' | '700';
  align?: 'left' | 'center' | 'right';
}

export function Text({ variant = 'body', tone = 'primary', weight, align, style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const color =
    tone === 'brand' ? colors.brand : tone === 'inverse' ? colors.text.inverse : tone === 'error' ? colors.error : colors.text[tone];
  return (
    <NativeText
      {...rest}
      style={[styles.base, typeScale[variant], { color }, weight && { fontWeight: weight }, align && { textAlign: align }, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: { fontFamily },
});
