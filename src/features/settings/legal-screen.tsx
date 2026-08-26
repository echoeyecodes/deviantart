import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { Pressable } from '@/design/components/pressable';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { radius, space } from '@/design/tokens/spacing';
import { HtmlText } from '@/features/deviation-detail/html-text';
import { api } from '@/features/session/api';
import type { LegalDocument } from '@/sdk/resources/data';

const documents: { key: LegalDocument; label: string }[] = [
  { key: 'tos', label: 'Terms of Service' },
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'submission', label: 'Submission Policy' },
];

/** Site policies from the API. */
export function LegalScreen() {
  const { colors } = useTheme();
  const [active, setActive] = useState<LegalDocument>('tos');
  const document = useQuery({
    queryKey: ['legal', active],
    queryFn: ({ signal }) => api.data.document(active, signal),
    staleTime: 24 * 60 * 60_000,
  });

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen options={{ title: 'Legal' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <View style={styles.tabs}>
          {documents.map((entry) => {
            const selected = entry.key === active;
            return (
              <Pressable
                key={entry.key}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setActive(entry.key);
                }}
                style={[styles.tab, { backgroundColor: colors.bg.secondary, borderColor: selected ? colors.brand : colors.stroke.default }]}
              >
                <Text variant="body" tone={selected ? 'brand' : 'primary'} weight="500">
                  {entry.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {document.isPending ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : document.data ? (
          <HtmlText html={document.data} variant="body" />
        ) : (
          <Text tone="error">{document.error?.message}</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: space.gutter, gap: space.lg },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tab: { paddingHorizontal: space.md, height: 36, justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1 },
  loader: { padding: space.xxxl },
});
