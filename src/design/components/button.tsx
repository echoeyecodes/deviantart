import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme-context';
import { gradients } from '../tokens/palette';
import { radius, space } from '../tokens/spacing';
import { Icon, type IconName } from './icon';
import { Pressable, type PressableProps } from './pressable';
import { Text, type TextTone } from './text';

export type ButtonVariant = 'brand' | 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonContextValue {
  variant: ButtonVariant;
  size: ButtonSize;
  tone: TextTone;
  color: string;
}

const ButtonContext = createContext<ButtonContextValue>({ variant: 'secondary', size: 'md', tone: 'primary', color: '#fff' });

export interface ButtonRootProps extends Omit<PressableProps, 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Fills the parent's width. */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
}

const heights: Record<ButtonSize, number> = { sm: 32, md: 40, lg: 48 };
const paddings: Record<ButtonSize, number> = { sm: space.md, md: space.lg, lg: space.xl };

/** Compound button: `Root` sets variant and size, `Icon` and `Label` read them from context. */
function Root({ variant = 'secondary', size = 'md', block = false, style, children, ...rest }: PropsWithChildren<ButtonRootProps>) {
  const { colors, scheme } = useTheme();
  const isBrand = variant === 'brand';
  const tone: TextTone = isBrand ? 'inverse' : variant === 'primary' ? 'inverse' : 'primary';
  const color = isBrand ? colors.onBrand : variant === 'primary' ? colors.text.inverse : colors.text.primary;
  const frame: ViewStyle = {
    height: heights[size],
    paddingHorizontal: paddings[size],
    borderRadius: radius.sm,
    alignSelf: block ? 'stretch' : 'center',
    backgroundColor: variant === 'primary' ? colors.text.primary : variant === 'secondary' ? 'transparent' : undefined,
    borderWidth: variant === 'secondary' ? 1 : 0,
    borderColor: variant === 'secondary' ? (scheme === 'dark' ? colors.text.primary : colors.stroke.strong) : undefined,
  };
  return (
    <ButtonContext.Provider value={{ variant, size, tone, color }}>
      <Pressable {...rest} style={[styles.root, frame, style]} accessibilityRole="button">
        {isBrand ? (
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        ) : null}
        <View style={styles.content}>{children}</View>
      </Pressable>
    </ButtonContext.Provider>
  );
}

function ButtonIcon({ name, size }: { name: IconName; size?: number }) {
  const { color, size: buttonSize } = useContext(ButtonContext);
  return <Icon name={name} color={color} size={size ?? (buttonSize === 'sm' ? 16 : 20)} />;
}

function Label({ children }: PropsWithChildren) {
  const { tone, size } = useContext(ButtonContext);
  return (
    <Text variant={size === 'sm' ? 'small' : 'bodyLarge'} tone={tone} weight="700" numberOfLines={1}>
      {children}
    </Text>
  );
}

export const Button = { Root, Icon: ButtonIcon, Label };

const styles = StyleSheet.create({
  root: { justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
