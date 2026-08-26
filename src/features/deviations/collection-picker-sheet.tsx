import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Icon } from '@/design/components/icon';
import { Sheet } from '@/design/sheet/sheet';
import { useSheet, useSheetControls } from '@/design/sheet/sheet-host';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { space } from '@/design/tokens/spacing';
import { foldersQuery, profileKeys } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import type { Deviation } from '@/sdk/types';

import { useOverridesStore } from './overrides-store';

/** Picks the collections a deviation is faved into. */
export function CollectionPickerSheet({ deviation }: { deviation: Deviation }) {
  const { colors } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { dismiss } = useSheetControls();
  const user = useCurrentUser();
  const patch = useOverridesStore((state) => state.patchDeviation);
  const username = user?.username ?? '';
  const folders = useQuery({ ...foldersQuery(username, 'collections'), enabled: Boolean(username) });
  const [selected, setSelected] = useState<string[]>([]);

  const save = useMutation({
    mutationFn: () => api.collections.fave(deviation.deviationid, selected),
    onSuccess: (count) => {
      patch(deviation.deviationid, { isFavourited: true, favourites: count });
      void queryClient.invalidateQueries({ queryKey: profileKeys.folders(username, 'collections') });
      toast.show({
        title: `Added to ${selected.length} ${selected.length === 1 ? 'folder' : 'folders'}`,
        kind: 'success',
        icon: 'faveActive',
      });
      dismiss();
    },
    onError: (error) => toast.show({ title: "Couldn't add to your collection", message: error.message, kind: 'error' }),
  });

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <Sheet.Root>
      <Sheet.Header title="Add to collection" subtitle={deviation.title ?? 'Untitled'} />
      <Sheet.Group>
        {folders.isPending ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : (
          (folders.data ?? []).map((folder, index) => (
            <View key={folder.folderid}>
              {index > 0 ? <Sheet.Separator /> : null}
              <Sheet.Item
                icon={selected.includes(folder.folderid) ? 'check' : 'collect'}
                label={folder.name}
                detail={folder.size !== undefined ? `${folder.size} items` : undefined}
                keepOpen
                onPress={() => toggle(folder.folderid)}
                trailing={selected.includes(folder.folderid) ? <Icon name="check" size={18} tone="brand" /> : undefined}
              />
            </View>
          ))
        )}
      </Sheet.Group>
      <Sheet.Group>
        <Sheet.Item
          icon="faveActive"
          label={save.isPending ? 'Saving…' : `Add to ${selected.length || 'selected'} folders`}
          disabled={selected.length === 0 || save.isPending}
          keepOpen
          onPress={() => save.mutate()}
        />
      </Sheet.Group>
    </Sheet.Root>
  );
}

export function useCollectionPicker(deviation: Deviation) {
  const sheet = useSheet();
  return useCallback(() => sheet.present(() => <CollectionPickerSheet deviation={deviation} />), [deviation, sheet]);
}

const styles = StyleSheet.create({
  loader: { padding: space.lg },
});
