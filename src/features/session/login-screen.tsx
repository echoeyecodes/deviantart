import { useMutation } from '@tanstack/react-query';
import { CodeChallengeMethod, ResponseType, exchangeCodeAsync, useAuthRequest } from 'expo-auth-session';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/design/components/button';
import { Icon, type IconName } from '@/design/components/icon';
import { Logo } from '@/design/components/logo';
import { Text } from '@/design/components/text';
import { useTheme } from '@/design/theme-context';
import { palette } from '@/design/tokens/palette';
import { radius, space } from '@/design/tokens/spacing';
import { toTokenSet } from '@/sdk/oauth';

import { discovery, oauthConfig } from './oauth-config';
import { useSessionStore } from './session-store';

WebBrowser.maybeCompleteAuthSession();

const points: { icon: IconName; title: string; detail: string }[] = [
  { icon: 'sparkle', title: 'Browse the largest art community', detail: 'Daily picks, topics, and a feed tuned to you.' },
  { icon: 'people', title: 'Watch the artists you love', detail: 'New work from them lands in your Watch feed.' },
  { icon: 'plus', title: 'Post from your phone', detail: 'Artwork, journals, literature, and statuses.' },
];

/** Signs in with Authorization Code + PKCE through the system browser. */
export function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const signIn = useSessionStore((state) => state.signIn);

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: oauthConfig.clientId,
      redirectUri: oauthConfig.redirectUri,
      scopes: oauthConfig.scopes,
      responseType: ResponseType.Code,
      usePKCE: true,
      codeChallengeMethod: CodeChallengeMethod.S256,
    },
    discovery,
  );

  const exchange = useMutation({
    mutationFn: async (code: string) => {
      const token = await exchangeCodeAsync(
        {
          clientId: oauthConfig.clientId,
          code,
          redirectUri: oauthConfig.redirectUri,
          extraParams: request?.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
        },
        discovery,
      );
      await signIn(
        toTokenSet({
          access_token: token.accessToken,
          refresh_token: token.refreshToken,
          expires_in: token.expiresIn ?? 3600,
          token_type: token.tokenType,
          scope: token.scope,
        }),
      );
    },
  });

  const { mutate } = exchange;
  useEffect(() => {
    if (response?.type === 'success' && response.params.code) mutate(response.params.code);
  }, [mutate, response]);

  const authError =
    response?.type === 'error' ? (response.error?.description ?? response.error?.message ?? 'Authorization failed') : undefined;
  const error = exchange.error ? (exchange.error instanceof Error ? exchange.error.message : 'Sign-in failed') : authError;
  const busy = exchange.isPending;
  const ready = Boolean(request) && Boolean(oauthConfig.clientId);

  return (
    <View style={[styles.screen, { backgroundColor: palette.gray9 }]}>
      <LinearGradient
        colors={['rgba(0,229,155,0.22)', 'rgba(0,229,155,0)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.7 }}
        style={[styles.glow, { width: width * 1.6, left: -width * 0.3, top: -width * 0.5, height: width * 1.6, borderRadius: width * 0.8 }]}
      />

      <View style={[styles.hero, { paddingTop: insets.top + space.xxxl * 2 }]}>
        <Animated.View entering={FadeInDown.duration(500).delay(80)} style={styles.mark}>
          <Logo size={96} />
        </Animated.View>
        <Animated.View entering={FadeInDown.duration(500).delay(180)} style={styles.titles}>
          <Text variant="display" align="center" style={styles.title}>
            DeviantArt
          </Text>
          <Text variant="bodyLarge" tone="secondary" align="center">
            Where art and community thrive.
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInUp.duration(500).delay(300)} style={styles.points}>
          {points.map((point) => (
            <View key={point.title} style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: colors.bg.secondary, borderColor: colors.stroke.subtle }]}>
                <Icon name={point.icon} size={20} tone="brand" />
              </View>
              <View style={styles.pointText}>
                <Text variant="bodyLarge" weight="600">
                  {point.title}
                </Text>
                <Text variant="small" tone="secondary">
                  {point.detail}
                </Text>
              </View>
            </View>
          ))}
        </Animated.View>
      </View>

      <Animated.View entering={FadeInUp.duration(500).delay(420)} style={[styles.actions, { paddingBottom: insets.bottom + space.xl }]}>
        {error ? (
          <View style={[styles.notice, { backgroundColor: colors.bg.secondary, borderColor: colors.error }]}>
            <Icon name="close" size={16} tone="error" />
            <Text variant="small" tone="error" style={styles.noticeText}>
              {error}
            </Text>
          </View>
        ) : null}
        {!oauthConfig.clientId ? (
          <View style={[styles.notice, { backgroundColor: colors.bg.secondary, borderColor: colors.warning }]}>
            <Text variant="small" tone="secondary" style={styles.noticeText}>
              Set EXPO_PUBLIC_DA_CLIENT_ID to enable sign-in.
            </Text>
          </View>
        ) : null}
        <Button.Root variant="brand" size="lg" block disabled={!ready || busy} onPress={() => void promptAsync()} haptic>
          {busy ? (
            <ActivityIndicator color={colors.onBrand} />
          ) : (
            <>
              <Button.Icon name="logo" size={22} />
              <Button.Label>Continue with DeviantArt</Button.Label>
            </>
          )}
        </Button.Root>
        <Text variant="caption" tone="tertiary" align="center" style={styles.legal}>
          You sign in on deviantart.com; this app never sees your password.{' '}
          <Text variant="caption" tone="secondary" onPress={() => void Linking.openURL('https://www.deviantart.com/about/policy/service/')}>
            Terms
          </Text>
          {' · '}
          <Text variant="caption" tone="secondary" onPress={() => void Linking.openURL('https://www.deviantart.com/about/policy/privacy/')}>
            Privacy
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between' },
  glow: { position: 'absolute' },
  hero: { paddingHorizontal: space.gutter, gap: space.xxl, alignItems: 'center' },
  mark: { width: 120, height: 120, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  titles: { gap: space.xs },
  title: { letterSpacing: -0.5 },
  points: { alignSelf: 'stretch', gap: space.lg, paddingTop: space.md },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pointIcon: { width: 40, height: 40, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, gap: 1 },
  actions: { paddingHorizontal: space.gutter, gap: space.md },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  noticeText: { flex: 1 },
  legal: { paddingHorizontal: space.md },
});
