import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { Sheet } from '@/design/sheet/sheet';
import { useSheet, useSheetControls } from '@/design/sheet/sheet-host';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { space } from '@/design/tokens/spacing';
import { foldersQuery, profileKeys, type FolderKind } from '@/features/profile/profile-queries';
import { api } from '@/features/session/api';
import { useCurrentUser } from '@/features/session/use-session';
import type { Deviation } from '@/sdk/types';

export interface FolderActionsProps {
  deviation: Deviation;
  kind: FolderKind;
  /** Current folder, when opened from one; enables move and remove. */
  fromFolderId?: string;
}

/** Copies, moves, or removes a deviation between the viewer's folders. */
export function FolderActionsSheet({ deviation, kind, fromFolderId }: FolderActionsProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { dismiss } = useSheetControls();
  const user = useCurrentUser();
  const username = user?.username ?? '';
  const folders = useQuery({ ...foldersQuery(username, kind), enabled: Boolean(username) });
  const resource = kind === 'gallery' ? api.gallery : api.collections;
  const noun = kind === 'gallery' ? 'gallery' : 'favourites';

  const invalidate = () => queryClient.invalidateQueries({ queryKey: profileKeys.profile(username) });

  const copy = useMutation({
    mutationFn: (target: string) =>
      fromFolderId
        ? resource.moveDeviations(fromFolderId, target, [deviation.deviationid])
        : resource.copyDeviations(target, [deviation.deviationid]),
    onSuccess: (_ok, target) => {
      void invalidate();
      toast.show({
        title: `${fromFolderId ? 'Moved to' : 'Added to'} ${folders.data?.find((folder) => folder.folderid === target)?.name ?? 'folder'}`,
        kind: 'success',
      });
      dismiss();
    },
    onError: (error) => toast.show({ title: `Couldn't update the ${noun} folder`, message: error.message, kind: 'error' }),
  });

  const remove = useMutation({
    mutationFn: () => resource.removeDeviations(fromFolderId ?? '', [deviation.deviationid]),
    onSuccess: () => {
      void invalidate();
      toast.show({ title: 'Removed from folder', kind: 'success' });
      dismiss();
    },
    onError: (error) => toast.show({ title: "Couldn't remove it", message: error.message, kind: 'error' }),
  });

  const busy = copy.isPending || remove.isPending;

  return (
    <Sheet.Root>
      <Sheet.Header
        title={fromFolderId ? `Move to a ${noun} folder` : `Add to a ${noun} folder`}
        subtitle={deviation.title ?? 'Untitled'}
      />
      <Sheet.Group>
        {folders.isPending ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : null}
        {(folders.data ?? [])
          .filter((folder) => folder.folderid !== fromFolderId)
          .map((folder, index) => (
            <Sheet.Item
              key={folder.folderid}
              icon={index === 0 ? 'collect' : undefined}
              label={folder.name}
              detail={folder.size !== undefined ? `${folder.size} items` : undefined}
              disabled={busy}
              keepOpen
              onPress={() => copy.mutate(folder.folderid)}
            />
          ))}
      </Sheet.Group>
      {fromFolderId ? (
        <Sheet.Group>
          <Sheet.Item icon="close" label="Remove from this folder" destructive disabled={busy} keepOpen onPress={() => remove.mutate()} />
        </Sheet.Group>
      ) : null}
    </Sheet.Root>
  );
}

export function useFolderActions(props: FolderActionsProps) {
  const sheet = useSheet();
  return useCallback(() => sheet.present(() => <FolderActionsSheet {...props} />), [props, sheet]);
}

const styles = StyleSheet.create({
  loader: { padding: space.md },
});
