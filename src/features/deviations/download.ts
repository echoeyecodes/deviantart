import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { useMutation } from '@tanstack/react-query';

import { useToast } from '@/design/toast/toast-host';
import { api } from '@/features/session/api';
import { largestImage } from '@/sdk/media';
import type { Deviation } from '@/sdk/types';

/** Saves the original file, or the largest rendition when downloads are disabled, to the photo library. */
export function useDownload(deviation: Deviation) {
  const toast = useToast();
  return useMutation({
    mutationFn: async () => {
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) throw new Error('Photo library access was not granted');
      const source = deviation.is_downloadable ? await api.deviations.download(deviation.deviationid).catch(() => undefined) : undefined;
      const url = source?.src ?? largestImage(deviation)?.src;
      if (!url) throw new Error('Nothing to download');
      const extension =
        (source?.filename ?? url.split('?')[0])
          .split('.')
          .pop()
          ?.toLowerCase()
          .replace(/[^a-z0-9]/g, '') || 'jpg';
      const target = `${FileSystem.cacheDirectory}download-${deviation.deviationid}.${extension}`;
      const result = await FileSystem.downloadAsync(url, target);
      if (result.status !== 200) throw new Error(`Download failed (HTTP ${result.status})`);
      await MediaLibrary.Asset.create(result.uri);
    },
    onMutate: () => toast.show({ title: 'Downloading…', icon: 'download', duration: 1500 }),
    onSuccess: () => toast.show({ title: 'Saved to Photos', kind: 'success', icon: 'download' }),
    onError: (error) =>
      toast.show({ title: "Couldn't save the artwork", message: error instanceof Error ? error.message : undefined, kind: 'error' }),
  });
}
