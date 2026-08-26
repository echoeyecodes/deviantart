import { Stack } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { Divider } from '@/design/components/divider';
import { Icon, type IconName } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { useCurrentUser } from '@/features/session/use-session';
import { formatDate } from '@/lib/format';

interface Row {
  label: string;
  value: string;
}

interface Link {
  icon: IconName;
  label: string;
  detail: string;
  url: string;
}

/** Read-only account details with links to the site's settings pages. */
export function AccountScreen() {
  const { colors } = useTheme();
  const user = useCurrentUser();
  const rows: Row[] = [
    { label: 'Username', value: user?.username ?? '' },
    { label: 'Email', value: user?.email ?? 'Hidden' },
    { label: 'Verified', value: user?.verified ? 'Yes' : 'No' },
    { label: 'Membership', value: user?.type === 'premium' ? 'Core' : user?.type === 'regular' ? 'Free' : (user?.type ?? '') },
    { label: 'Joined', value: formatDate(user?.details?.joindate) },
    { label: 'Country', value: user?.geo?.country ?? 'Not set' },
    { label: 'Time zone', value: user?.geo?.timezone ?? '' },
    { label: 'Mature content', value: user?.mature_content ? 'Shown' : 'Hidden' },
    { label: 'Newsletter', value: user?.newsletter ? 'Subscribed' : 'Off' },
  ].filter((row) => row.value);

  const links: Link[] = [
    {
      icon: 'lock',
      label: 'Account & password',
      detail: 'Email, password, two-factor',
      url: 'https://www.deviantart.com/settings/general',
    },
    {
      icon: 'eye',
      label: 'Browsing & mature content',
      detail: 'What you see across DeviantArt',
      url: 'https://www.deviantart.com/settings/browsing',
    },
    {
      icon: 'bell',
      label: 'Notifications & email',
      detail: 'Digests and alerts',
      url: 'https://www.deviantart.com/settings/notifications',
    },
    {
      icon: 'people',
      label: 'Privacy & blocking',
      detail: 'Blocked users, profile visibility',
      url: 'https://www.deviantart.com/settings/privacy',
    },
    { icon: 'crown', label: 'Core membership', detail: 'Plans and billing', url: 'https://www.deviantart.com/core-membership' },
  ];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Account' }} />
      <View style={[styles.card, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.subtle }]}>
        {rows.map((row, index) => (
          <View key={row.label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.row}>
              <Text tone="secondary">{row.label}</Text>
              <Text weight="600" numberOfLines={1} style={styles.value}>
                {row.value}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <Text variant="small" tone="tertiary" style={styles.note}>
        These settings can only be changed on deviantart.com; the links open the right page.
      </Text>
      <View style={[styles.card, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.subtle }]}>
        {links.map((link, index) => (
          <View key={link.label}>
            {index > 0 ? <Divider /> : null}
            <Pressable onPress={() => void Linking.openURL(link.url)} style={styles.link} pressScale={0.99}>
              <Icon name={link.icon} size={22} tone="secondary" />
              <View style={styles.linkText}>
                <Text variant="bodyLarge">{link.label}</Text>
                <Text variant="small" tone="tertiary">
                  {link.detail}
                </Text>
              </View>
              <Icon name="forward" size={16} tone="tertiary" />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.gutter, gap: space.lg },
  card: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: space.lg,
    minHeight: 48,
  },
  value: { flexShrink: 1, textAlign: 'right' },
  note: { paddingHorizontal: space.xs },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 60 },
  linkText: { flex: 1, gap: 2 },
});
