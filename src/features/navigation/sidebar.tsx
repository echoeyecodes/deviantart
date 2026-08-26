import { useRouter, type Href } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/design/components/avatar';
import { CoreBadge } from '@/design/components/core-badge';
import { Divider } from '@/design/components/divider';
import { Icon, type IconName } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { radius, space } from '@/design/tokens/spacing';
import { useSessionStore } from '@/features/session/session-store';
import { useAppearanceSheet } from '@/features/settings/appearance-sheet';
import { useCurrentUser } from '@/features/session/use-session';
import { formatCount } from '@/lib/format';

interface Item {
  icon: IconName;
  label: string;
  detail?: string;
  href?: Href;
  url?: string;
  onPress?: () => void;
}

/** Drawer content. */
export interface SidebarProps {
  navigation: { closeDrawer(): void };
}

export function Sidebar({ navigation }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useCurrentUser();
  const signOut = useSessionStore((state) => state.signOut);
  const openAppearance = useAppearanceSheet();
  const username = user?.username ?? '';

  const go = (item: Item) => {
    navigation.closeDrawer();
    if (item.onPress) item.onPress();
    else if (item.href) router.push(item.href);
    else if (item.url) void Linking.openURL(item.url);
  };

  const sections: { title?: string; items: Item[] }[] = [
    {
      items: [
        { icon: 'person', label: 'Your profile', href: '/me' },
        { icon: 'collect', label: 'Gallery folders', href: { pathname: '/folders/[kind]', params: { kind: 'gallery' } } },
        { icon: 'faveActive', label: 'Favourites folders', href: { pathname: '/folders/[kind]', params: { kind: 'collections' } } },
        {
          icon: 'people',
          label: 'Watching',
          detail: formatCount(user?.stats?.friends),
          href: { pathname: '/user/[username]/watching', params: { username } },
        },
        {
          icon: 'eye',
          label: 'Watchers',
          detail: formatCount(user?.stats?.watchers),
          href: { pathname: '/user/[username]/watchers', params: { username } },
        },
      ],
    },
    {
      title: 'Create',
      items: [
        { icon: 'plus', label: 'Submit artwork', href: '/create/artwork' },
        { icon: 'comment', label: 'Post a status', href: '/create/status' },
        { icon: 'sparkle', label: 'Write a journal', href: '/create/journal' },
        { icon: 'filter', label: 'Write literature', href: '/create/literature' },
      ],
    },
    {
      title: 'Explore',
      items: [
        { icon: 'spark', label: 'Daily Deviations', href: '/daily' },
        { icon: 'filter', label: 'Topics', href: '/search' },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: 'person', label: 'Edit profile', href: '/settings/edit-profile' },
        { icon: 'lock', label: 'Account & preferences', href: '/settings/account' },
        { icon: 'eye', label: 'Appearance', onPress: () => setTimeout(openAppearance, 300) },
        { icon: 'link', label: 'Legal', href: '/settings/legal' },
        { icon: 'crown', label: 'Core membership', detail: 'deviantart.com', url: 'https://www.deviantart.com/core-membership' },
        { icon: 'link', label: 'Open deviantart.com', url: `https://www.deviantart.com/${username.toLowerCase()}` },
        { icon: 'logout', label: 'Sign out', onPress: () => void signOut() },
      ],
    },
  ];

  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.xl }}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => go({ icon: 'person', label: '', href: '/me' })} style={styles.identity} pressScale={0.98}>
        <Avatar uri={user?.usericon} size={64} />
        <View style={styles.identityText}>
          <View style={styles.nameRow}>
            <Text variant="title" numberOfLines={1} style={styles.name}>
              {username}
            </Text>
            <CoreBadge type={user?.type} />
          </View>
          {user?.profile?.tagline ? (
            <Text variant="small" tone="secondary" numberOfLines={2}>
              {user.profile.tagline}
            </Text>
          ) : null}
          <Text variant="small" tone="tertiary">
            {formatCount(user?.stats?.watchers)} watchers · {formatCount(user?.stats?.friends)} watching
          </Text>
        </View>
      </Pressable>
      <Divider style={styles.divider} />
      {sections.map((section, index) => (
        <View key={section.title ?? index} style={styles.section}>
          {section.title ? (
            <Text variant="mono" tone="tertiary" style={styles.sectionTitle}>
              {section.title}
            </Text>
          ) : null}
          {section.items.map((item) => (
            <Pressable key={item.label} onPress={() => go(item)} style={styles.item} pressScale={0.98}>
              <Icon name={item.icon} size={22} tone="secondary" />
              <Text variant="bodyLarge" style={styles.itemLabel}>
                {item.label}
              </Text>
              {item.detail ? (
                <Text variant="small" tone="tertiary">
                  {item.detail}
                </Text>
              ) : null}
              {item.url ? <Icon name="forward" size={16} tone="tertiary" /> : null}
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.gutter },
  identityText: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1 },
  divider: { marginVertical: space.lg },
  section: { paddingBottom: space.md },
  sectionTitle: { paddingHorizontal: space.gutter, paddingBottom: space.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.gutter,
    height: 48,
    borderRadius: radius.md,
    marginHorizontal: space.sm,
  },
  itemLabel: { flex: 1 },
});
