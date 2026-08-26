import { useMutation, useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';

import { Sheet } from '@/design/sheet/sheet';
import { useSheet, useSheetControls } from '@/design/sheet/sheet-host';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { space } from '@/design/tokens/spacing';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import { DEFAULT_WATCH, type WatchSettings } from '@/sdk/resources/users';

import { useOverridesStore } from '../deviations/overrides-store';

const OPTIONS: { key: keyof WatchSettings; label: string; detail: string }[] = [
  { key: 'deviations', label: 'Deviations', detail: 'New artwork in your Watch feed' },
  { key: 'journals', label: 'Journals & statuses', detail: 'Posts they write' },
  { key: 'collections', label: 'Favourites', detail: 'Work they favourite' },
  { key: 'activity', label: 'Activity', detail: 'Comments and other activity' },
  { key: 'scraps', label: 'Scraps', detail: 'Sketches and works in progress' },
  { key: 'critiques', label: 'Critiques', detail: 'Critiques they write' },
  { key: 'forum_threads', label: 'Forum threads', detail: 'Threads they start' },
  { key: 'friend', label: 'Mark as friend', detail: 'Shows in your friends list' },
];

/** Per-user watch options; saving re-sends the watch. */
export function WatchSettingsSheet({ username }: { username: string }) {
  const { colors } = useTheme();
  const me = useCurrentUser();
  const current = useQuery({
    queryKey: ['watch-settings', me?.username, username.toLowerCase()],
    queryFn: ({ signal }) => api.users.watchSettings(me?.username ?? '', username, signal),
    enabled: Boolean(me),
    staleTime: 60_000,
  });
  if (current.isPending) {
    return (
      <Sheet.Root>
        <Sheet.Header title={`Watching ${username}`} subtitle="Loading your settings…" />
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      </Sheet.Root>
    );
  }
  return <WatchSettingsForm username={username} initial={current.data ?? DEFAULT_WATCH} />;
}

function WatchSettingsForm({ username, initial }: { username: string; initial: WatchSettings }) {
  const { colors } = useTheme();
  const toast = useToast();
  const { dismiss } = useSheetControls();
  const setWatching = useOverridesStore((state) => state.setWatching);
  const [settings, setSettings] = useState<WatchSettings>(initial);

  const save = useMutation({
    mutationFn: () => api.users.watch(username, settings),
    onSuccess: () => {
      setWatching(username, true);
      toast.show({ title: `Watch settings saved for ${username}`, kind: 'success' });
      dismiss();
    },
    onError: (error) => toast.show({ title: "Couldn't save watch settings", message: error.message, kind: 'error' }),
  });

  return (
    <Sheet.Root>
      <Sheet.Header title={`Watching ${username}`} subtitle="Choose what shows up from them" />
      <Sheet.Group>
        {OPTIONS.map((option, index) => (
          <View key={option.key}>
            {index > 0 ? <Sheet.Separator /> : null}
            <View style={styles.row}>
              <Sheet.Item
                label={option.label}
                detail={option.detail}
                keepOpen
                onPress={() => setSettings((state) => ({ ...state, [option.key]: !state[option.key] }))}
              />
              <Switch
                value={settings[option.key]}
                onValueChange={(value) => setSettings((state) => ({ ...state, [option.key]: value }))}
                trackColor={{ true: colors.brand }}
                style={styles.switch}
              />
            </View>
          </View>
        ))}
      </Sheet.Group>
      <Sheet.Group>
        <Sheet.Item
          icon="check"
          label={save.isPending ? 'Saving…' : 'Save'}
          disabled={save.isPending}
          keepOpen
          onPress={() => save.mutate()}
        />
      </Sheet.Group>
    </Sheet.Root>
  );
}

export function useWatchSettingsSheet(username: string) {
  const sheet = useSheet();
  return useCallback(() => sheet.present(() => <WatchSettingsSheet username={username} />), [sheet, username]);
}

const styles = StyleSheet.create({
  loader: { padding: space.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  switch: { marginRight: space.lg },
});
