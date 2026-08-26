import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme-context';
import { radius } from '../tokens/spacing';
import { Text } from './text';

const labels: Partial<Record<string, { label: string; key: 'generic' | 'plus' | 'pro' | 'proPlus' | 'max' }>> = {
  core: { label: 'CORE', key: 'generic' },
  premium: { label: 'CORE', key: 'generic' },
  core_plus: { label: 'PRO', key: 'plus' },
  core_pro: { label: 'PRO', key: 'pro' },
  core_pro_plus: { label: 'PRO+', key: 'proPlus' },
  core_max: { label: 'MAX', key: 'max' },
};

/** Core membership tag shown after a username. */
export function CoreBadge({ type }: { type: string | undefined }) {
  const { colors } = useTheme();
  const entry = type ? labels[type] : undefined;
  if (!entry) return null;
  return (
    <View style={[styles.badge, { backgroundColor: colors.core[entry.key] }]}>
      <Text variant="caption" weight="700" style={styles.label}>
        {entry.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.xs, paddingHorizontal: 4, height: 15, justifyContent: 'center' },
  label: { fontSize: 9, lineHeight: 11, color: '#06070d' },
});
