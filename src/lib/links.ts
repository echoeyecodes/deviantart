import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Linking } from 'react-native';

import { resolveLink } from './link-target';

/** Opens deviantart.com links in-app where a screen exists, otherwise in the browser. */
export function useOpenLink() {
  const router = useRouter();
  return useCallback(
    (href: string) => {
      const target = resolveLink(href);
      if (target.kind === 'tag') router.push({ pathname: '/tag/[tag]', params: { tag: target.tag } });
      else if (target.kind === 'user') router.push({ pathname: '/user/[username]', params: { username: target.username } });
      else void Linking.openURL(target.url);
    },
    [router],
  );
}
