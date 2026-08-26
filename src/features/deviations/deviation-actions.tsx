import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useCallback, useContext } from 'react';
import { Linking, Platform, Share, useWindowDimensions } from 'react-native';

import { Sheet } from '@/design/sheet/sheet';
import { useSheet } from '@/design/sheet/sheet-host';
import { useToast } from '@/design/toast/toast-host';
import { radius } from '@/design/tokens/spacing';
import { useCurrentUser } from '@/features/session/use-session';
import { useWatch } from '@/features/users/watch-mutation';
import { hasImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

import { useRouter } from 'expo-router';

import { useCollectionPicker } from './collection-picker-sheet';
import { useFolderActions } from './folder-actions-sheet';
import { FeedSourceContext, useOpenProfile } from './deviation-navigation';
import { DeviationImage } from './deviation-image';

/** Deviation menu content, composed from sheet parts. */
export function DeviationActionsSheet({ deviation }: { deviation: Deviation }) {
  const { scale } = useWindowDimensions();
  const author = deviation.author;
  const watch = useWatch(author?.username ?? '', author?.is_watching);
  const openProfile = useOpenProfile();
  const toast = useToast();
  const router = useRouter();
  const sheet = useSheet();
  const openCollections = useCollectionPicker(deviation);
  const me = useCurrentUser();
  const source = useContext(FeedSourceContext);
  const isOwn = Boolean(me && author && me.username.toLowerCase() === author.username.toLowerCase());
  const fromFolder =
    source && (source.kind === 'gallery' || source.kind === 'collections') && source.folderId ? source.folderId : undefined;
  const openGalleryFolders = useFolderActions({
    deviation,
    kind: 'gallery',
    fromFolderId: source?.kind === 'gallery' ? fromFolder : undefined,
  });
  const openCollectionFolders = useFolderActions({
    deviation,
    kind: 'collections',
    fromFolderId: source?.kind === 'collections' ? fromFolder : undefined,
  });
  const url = deviation.url ?? `https://www.deviantart.com/deviation/${deviation.deviationid}`;
  const title = deviation.title ?? 'Untitled';

  return (
    <Sheet.Root>
      <Sheet.Header
        title={title}
        subtitle={author ? `by ${author.username}` : undefined}
        leading={
          hasImage(deviation) ? (
            <DeviationImage deviation={deviation} width={48} height={48} scale={scale} borderRadius={radius.md} priority="high" />
          ) : undefined
        }
      />
      <Sheet.Group>
        <Sheet.Item
          icon="share"
          label="Share"
          onPress={() => void Share.share({ url, message: Platform.OS === 'android' ? url : title })}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="link"
          label="Copy link"
          onPress={() => {
            void Clipboard.setStringAsync(url);
            toast.show({ title: 'Link copied', kind: 'success', icon: 'link' });
          }}
        />
        <Sheet.Separator />
        <Sheet.Item icon="forward" label="Open on DeviantArt" detail="deviantart.com" onPress={() => void Linking.openURL(url)} />
      </Sheet.Group>
      {isOwn ? (
        <Sheet.Group>
          <Sheet.Item
            icon="filter"
            label="Edit"
            detail="Title, tags, mature, comments, folders"
            onPress={() => router.push({ pathname: '/edit/[id]', params: { id: deviation.deviationid } })}
          />
          <Sheet.Separator />
          <Sheet.Item
            icon="collect"
            label={source?.kind === 'gallery' && fromFolder ? 'Move to another gallery folder' : 'Add to a gallery folder'}
            keepOpen
            onPress={() => {
              sheet.dismiss();
              setTimeout(openGalleryFolders, 260);
            }}
          />
        </Sheet.Group>
      ) : null}
      <Sheet.Group>
        <Sheet.Item
          icon="collect"
          label={source?.kind === 'collections' && fromFolder ? 'Move to another favourites folder' : 'Add to a collection'}
          detail="Pick favourites folders"
          keepOpen
          onPress={() => {
            sheet.dismiss();
            setTimeout(source?.kind === 'collections' && fromFolder ? openCollectionFolders : openCollections, 260);
          }}
        />
        <Sheet.Separator />
        <Sheet.Item
          icon="faveActive"
          label="Who favourited this"
          detail={`${deviation.stats?.favourites ?? 0}`}
          onPress={() => router.push({ pathname: '/who-faved/[id]', params: { id: deviation.deviationid } })}
        />
      </Sheet.Group>
      {author ? (
        <Sheet.Group>
          <Sheet.Item icon="person" label={author.username} detail="View profile" onPress={() => openProfile(author.username)} />
          {watch.canWatch ? (
            <>
              <Sheet.Separator />
              <Sheet.Item
                icon={watch.isWatching ? 'close' : 'plus'}
                label={watch.isWatching ? `Unwatch ${author.username}` : `Watch ${author.username}`}
                destructive={watch.isWatching}
                onPress={watch.toggle}
              />
            </>
          ) : null}
        </Sheet.Group>
      ) : null}
    </Sheet.Root>
  );
}

/** Presents the deviation menu. */
export function useDeviationActions(deviation: Deviation) {
  const sheet = useSheet();
  return useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sheet.present(() => <DeviationActionsSheet deviation={deviation} />);
  }, [deviation, sheet]);
}
