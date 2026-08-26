import { FlashList } from '@shopify/flash-list';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, Alert, Platform, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button } from '@/design/components/button';
import { EmptyState } from '@/design/components/empty-state';
import { IconButton } from '@/design/components/icon-button';
import { Text } from '@/design/components/text';
import { Sheet } from '@/design/sheet/sheet';
import { usePromptSheet } from '@/design/sheet/prompt-sheet';
import { useSheet } from '@/design/sheet/sheet-host';
import { useTheme } from '@/design/theme-context';
import { useToast } from '@/design/toast/toast-host';
import { space } from '@/design/tokens/spacing';
import { api } from '@/features/session/api';
import { ApiError } from '@/sdk/errors';
import { useCurrentUser } from '@/features/session/use-session';
import { usePullRefresh } from '@/lib/use-pull-refresh';

import { FolderCard } from './folder-card';
import { foldersQuery, profileKeys, type FolderKind, type FolderSummary } from './profile-queries';

const COLUMNS = 2;
const GAP = space.md;

const keyExtractor = (folder: FolderSummary) => folder.folderid;

/** The Featured folder cannot be deleted; the API answers 500. */
const isProtected = (folder: FolderSummary) => folder.name.trim().toLowerCase() === 'featured';

/** Gallery or favourites folder browser with owner management. */
export function FoldersScreen({ kind, username: requested }: { kind: FolderKind; username?: string }) {
  const { colors } = useTheme();
  const { width, scale } = useWindowDimensions();
  const router = useRouter();
  const toast = useToast();
  const sheet = useSheet();
  const prompt = usePromptSheet();
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const username = requested ?? me?.username ?? '';
  const isOwner = username.toLowerCase() === me?.username.toLowerCase();
  const folders = useQuery({ ...foldersQuery(username, kind), enabled: Boolean(username) });
  const list = useMemo(() => folders.data ?? [], [folders.data]);
  const pull = usePullRefresh(folders.refetch);
  const resource = kind === 'gallery' ? api.gallery : api.collections;
  const noun = kind === 'gallery' ? 'Gallery' : 'Favourites';
  const cardWidth = Math.floor((width - space.gutter * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const invalidate = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.folders(username, kind) }),
        queryClient.invalidateQueries({ queryKey: profileKeys.profile(username) }),
      ]),
    [kind, queryClient, username],
  );

  const remove = useMutation({
    mutationFn: (id: string) => resource.removeFolder(id),
    onSuccess: async () => {
      await invalidate();
      toast.show({ title: 'Folder deleted', kind: 'success' });
    },
    onError: (error) =>
      toast.show({
        title: "Couldn't delete the folder",
        message:
          error instanceof ApiError && error.status >= 500
            ? 'DeviantArt refused; built-in folders like Featured cannot be removed.'
            : error.message,
        kind: 'error',
      }),
  });

  const reorder = useMutation({
    mutationFn: ({ id, position }: { id: string; position: number }) => resource.reorderFolder(id, position),
    onSuccess: () => void invalidate(),
    onError: (error) => toast.show({ title: "Couldn't move the folder", message: error.message, kind: 'error' }),
  });

  const openFolder = useCallback(
    (folder: FolderSummary) =>
      router.push({ pathname: '/folder/[kind]/[id]', params: { kind, id: folder.folderid, username, name: folder.name } }),
    [kind, router, username],
  );

  const createFolder = useCallback(
    () =>
      prompt({
        title: `New ${noun.toLowerCase()} folder`,
        placeholder: 'Folder name',
        confirmLabel: 'Create',
        onSubmit: async (name) => {
          await resource.createFolder(name);
          await invalidate();
          toast.show({ title: `“${name}” created`, kind: 'success' });
        },
      }),
    [invalidate, noun, prompt, resource, toast],
  );

  const openMenu = useCallback(
    (folder: FolderSummary, index: number) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const rename = () =>
        prompt({
          title: 'Rename folder',
          initialValue: folder.name,
          placeholder: 'Folder name',
          onSubmit: async (name) => {
            await resource.updateFolder(folder.folderid, { name });
            await invalidate();
            toast.show({ title: 'Folder renamed', kind: 'success' });
          },
        });
      const confirmDelete = () =>
        Alert.alert(
          `Delete “${folder.name}”?`,
          kind === 'gallery' ? 'Deviations in it stay in your gallery.' : 'Favourites in it stay favourited.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(folder.folderid) },
          ],
        );
      sheet.present(() => (
        <Sheet.Root>
          <Sheet.Header title={folder.name} subtitle={`${folder.size ?? 0} items`} />
          <Sheet.Group>
            <Sheet.Item icon="collect" label="Open" onPress={() => openFolder(folder)} />
            <Sheet.Separator />
            <Sheet.Item icon="filter" label="Rename" onPress={() => setTimeout(rename, 260)} />
          </Sheet.Group>
          <Sheet.Group>
            <Sheet.Item
              icon="back"
              label="Move up"
              disabled={index === 0}
              onPress={() => reorder.mutate({ id: folder.folderid, position: index - 1 })}
            />
            <Sheet.Separator />
            <Sheet.Item
              icon="forward"
              label="Move down"
              disabled={index >= list.length - 1}
              onPress={() => reorder.mutate({ id: folder.folderid, position: index + 1 })}
            />
          </Sheet.Group>
          {isProtected(folder) ? (
            <Sheet.Title>{"The Featured folder is part of every account and can't be deleted."}</Sheet.Title>
          ) : (
            <Sheet.Group>
              <Sheet.Item icon="close" label="Delete folder" destructive onPress={() => setTimeout(confirmDelete, 260)} />
            </Sheet.Group>
          )}
        </Sheet.Root>
      ));
    },
    [invalidate, kind, list.length, openFolder, prompt, remove, reorder, resource, sheet, toast],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: FolderSummary; index: number }) => (
      <View style={styles.cell}>
        <FolderCard
          folder={item}
          width={cardWidth}
          scale={scale}
          onPress={() => openFolder(item)}
          onLongPress={isOwner ? () => openMenu(item, index) : undefined}
          onMenu={isOwner ? () => openMenu(item, index) : undefined}
        />
      </View>
    ),
    [cardWidth, isOwner, openFolder, openMenu, scale],
  );

  const header = (
    <View style={styles.header}>
      <Text variant="heading">{noun}</Text>
      <Text tone="secondary">
        {list.length} {list.length === 1 ? 'folder' : 'folders'}
        {isOwner ? '' : ` · ${username}`}
      </Text>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg.primary }]}>
      <Stack.Screen
        options={{
          title: `${noun} folders`,
          headerRight:
            isOwner && Platform.OS !== 'ios' ? () => <IconButton name="plus" label="New folder" onPress={createFolder} /> : undefined,
          unstable_headerRightItems: isOwner
            ? () => [{ type: 'button', label: 'New', icon: { type: 'sfSymbol', name: 'plus' }, onPress: createFolder }]
            : () => [],
        }}
      />
      <FlashList
        data={list}
        numColumns={COLUMNS}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={
          folders.isPending ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <EmptyState
              title="No folders yet"
              message={isOwner ? `Folders keep your ${noun.toLowerCase()} organised.` : undefined}
              actionLabel={isOwner ? 'Create a folder' : undefined}
              onAction={isOwner ? createFolder : undefined}
            />
          )
        }
        ListFooterComponent={
          isOwner && list.length ? (
            <View style={styles.footer}>
              <Button.Root variant="secondary" block onPress={createFolder}>
                <Button.Icon name="plus" />
                <Button.Label>New folder</Button.Label>
              </Button.Root>
            </View>
          ) : (
            <View style={styles.footer} />
          )
        }
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={() => void pull.onRefresh()} tintColor={colors.brand} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: space.gutter - GAP / 2 },
  header: { paddingHorizontal: GAP / 2, paddingTop: space.md, paddingBottom: space.lg, gap: 2 },
  cell: { padding: GAP / 2, paddingBottom: space.lg },
  loader: { padding: space.xxxl },
  footer: { padding: space.gutter },
});
