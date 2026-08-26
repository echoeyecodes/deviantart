import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme-context';
import { radius, space } from '../tokens/spacing';
import { Icon, type IconName } from '../components/icon';
import { Text } from '../components/text';
import { useSheetControls } from './sheet-host';

/** Parts for composing sheet content. `Item` closes the sheet after its action unless `keepOpen` is set. */
function Root({ children }: PropsWithChildren) {
  return <View style={styles.root}>{children}</View>;
}

export interface SheetHeaderProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
}

function Header({ title, subtitle, leading }: SheetHeaderProps) {
  return (
    <View style={styles.header}>
      {leading}
      <View style={styles.headerText}>
        <Text variant="bodyLarge" weight="700" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Group({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  return <View style={[styles.group, { backgroundColor: colors.bg.secondary }]}>{children}</View>;
}

export interface SheetItemProps {
  icon?: IconName;
  label: string;
  detail?: string;
  destructive?: boolean;
  disabled?: boolean;
  /** Keep the sheet open after pressing. */
  keepOpen?: boolean;
  trailing?: ReactNode;
  onPress?: () => void;
}

function Item({ icon, label, detail, destructive, disabled, keepOpen, trailing, onPress }: SheetItemProps) {
  const { colors } = useTheme();
  const { dismiss } = useSheetControls();
  const tone = destructive ? 'error' : 'primary';
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        onPress?.();
        if (!keepOpen) dismiss();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.bg.tertiary }, disabled && styles.disabled]}
    >
      {icon ? <Icon name={icon} size={22} tone={destructive ? 'error' : 'secondary'} /> : null}
      <View style={styles.itemText}>
        <Text variant="bodyLarge" tone={tone} numberOfLines={1}>
          {label}
        </Text>
        {detail ? (
          <Text variant="small" tone="tertiary" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
}

function Separator() {
  const { colors } = useTheme();
  return <View style={[styles.separator, { backgroundColor: colors.divider.default }]} />;
}

function Title({ children }: PropsWithChildren) {
  return (
    <Text variant="small" tone="tertiary" style={styles.title}>
      {children}
    </Text>
  );
}

export const Sheet = { Root, Header, Group, Item, Separator, Title };

const styles = StyleSheet.create({
  root: { paddingHorizontal: space.sm, gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm, paddingVertical: space.sm },
  headerText: { flex: 1, gap: 2 },
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, paddingHorizontal: space.lg },
  itemText: { flex: 1 },
  disabled: { opacity: 0.4 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: space.lg + 22 + space.md },
  title: { paddingHorizontal: space.md, paddingTop: space.xs },
});
