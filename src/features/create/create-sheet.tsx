import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { Sheet } from '@/design/sheet/sheet';
import { useSheet } from '@/design/sheet/sheet-host';

/** The "+" menu. */
export function CreateSheet() {
  const router = useRouter();
  return (
    <Sheet.Root>
      <Sheet.Title>Create</Sheet.Title>
      <Sheet.Group>
        <Sheet.Item
          icon="plus"
          label="Submit artwork"
          detail="Upload an image to your gallery"
          onPress={() => router.push('/create/artwork')}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="comment"
          label="Post a status"
          detail="A short update for your watchers"
          onPress={() => router.push('/create/status')}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="sparkle"
          label="Write a journal"
          detail="A longer post with a title"
          onPress={() => router.push('/create/journal')}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="filter"
          label="Write literature"
          detail="Poetry or prose for your gallery"
          onPress={() => router.push('/create/literature')}
        />
      </Sheet.Group>
    </Sheet.Root>
  );
}

export function useCreateSheet() {
  const sheet = useSheet();
  return useCallback(() => sheet.present(() => <CreateSheet />), [sheet]);
}
