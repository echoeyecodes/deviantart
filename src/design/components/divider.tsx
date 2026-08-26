import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '../theme-context';

export interface DividerProps extends ViewProps {
  tone?: 'strong' | 'default' | 'subtle';
  inset?: number;
}

export function Divider({ tone = 'default', inset = 0, style, ...rest }: DividerProps) {
  const { colors } = useTheme();
  return <View {...rest} style={[styles.line, { backgroundColor: colors.divider[tone], marginHorizontal: inset }, style]} />;
}

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
