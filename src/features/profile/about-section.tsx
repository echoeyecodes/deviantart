import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/design/components/icon';
import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { RichText } from '@/features/deviation-detail/rich-text';
import { formatDeviantFor, parseTime } from '@/lib/format';
import type { UserProfile } from '@/sdk/types';

export function AboutSection({ profile }: { profile: UserProfile }) {
  const { colors } = useTheme();
  const [now] = useState(() => Date.now());
  const facts: { icon: IconName; text: string; url?: string }[] = [];
  if (profile.country && profile.country !== 'Unknown') facts.push({ icon: 'location', text: profile.country });
  const joined = parseTime(profile.user.details?.joindate);
  if (!Number.isNaN(joined)) facts.push({ icon: 'logo', text: `Deviant for ${formatDeviantFor((now - joined) / 1000)}` });
  if (profile.website) facts.push({ icon: 'link', text: profile.website.replace(/^https?:\/\//, ''), url: profile.website });

  const line = [profile.user_is_artist ? 'Artist' : undefined, profile.artist_level, profile.artist_specialty]
    .filter(Boolean)
    .join('  //  ');

  return (
    <View style={styles.wrap}>
      <Text variant="heading">About {profile.user.username}</Text>
      <View style={[styles.card, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.subtle }]}>
        {line ? <Text variant="bodyLarge">{line}</Text> : null}
        {facts.length ? (
          <View style={styles.facts}>
            {facts.map((fact) => (
              <Pressable
                key={fact.text}
                onPress={fact.url ? () => void Linking.openURL(fact.url!) : undefined}
                style={styles.fact}
                pressScale={fact.url ? 0.97 : 1}
              >
                <Icon name={fact.icon} size={20} tone="secondary" />
                <Text variant="bodyLarge" tone={fact.url ? 'brand' : 'primary'}>
                  {fact.text}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {profile.bio ? <RichText html={profile.bio} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.gutter, gap: space.lg },
  card: { padding: space.xl, borderRadius: radius.md, borderWidth: 1, gap: space.xl },
  facts: { gap: space.md },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
