import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useStackScreenOptions } from '@/design/navigation';
import { SheetHost } from '@/design/sheet/sheet-host';
import { ToastHost } from '@/design/toast/toast-host';
import { ThemeProvider, useTheme } from '@/design/theme-context';
import { setThrottledHandler } from '@/features/session/api';
import { useAppearance } from '@/features/settings/appearance-store';
import { useSessionStore } from '@/features/session/session-store';
import { useSessionStatus } from '@/features/session/use-session';
import { startConnectivityTracking } from '@/lib/connectivity';
import { persistOptions, queryClient } from '@/lib/query-client';
import { OfflineBanner } from '@/design/components/offline-banner';

SplashScreen.preventAutoHideAsync();
startConnectivityTracking();

let lastThrottleToast = 0;
function registerThrottleToast(toast: {
  show(options: { title: string; message?: string; kind?: 'info' | 'success' | 'error'; icon?: 'close' }): void;
}) {
  setThrottledHandler((pauseMs) => {
    if (Date.now() - lastThrottleToast < 15_000) return;
    lastThrottleToast = Date.now();
    toast.show({
      title: 'Slowing down',
      message: `DeviantArt is rate-limiting requests; pausing ${Math.round(pauseMs / 1000)}s.`,
      kind: 'error',
    });
  });
}

export default function RootLayout() {
  const hydrate = useSessionStore((state) => state.hydrate);
  const appearance = useAppearance((state) => state.appearance);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
            <ThemeProvider scheme={appearance === 'system' ? undefined : appearance}>
              <ToastHost onReady={registerThrottleToast}>
                <SheetHost>
                  <RootStack />
                  <OfflineBanner />
                </SheetHost>
              </ToastHost>
            </ThemeProvider>
          </PersistQueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const status = useSessionStatus();
  const { scheme } = useTheme();
  const screenOptions = useStackScreenOptions();

  useEffect(() => {
    if (status !== 'booting') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'booting') return null;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={screenOptions}>
        <Stack.Protected guard={status === 'authenticated'}>
          <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
          <Stack.Screen name="deviation/[id]" options={{ title: '' }} />
          <Stack.Screen name="user/[username]" options={{ title: '' }} />
          <Stack.Screen name="tag/[tag]" />
          <Stack.Screen name="topic/[topic]" />
          <Stack.Screen name="user/[username]/watchers" />
          <Stack.Screen name="user/[username]/watching" />
          <Stack.Screen name="who-faved/[id]" />
          <Stack.Screen name="folders/[kind]" />
          <Stack.Screen name="folder/[kind]/[id]" />
          <Stack.Screen name="daily" />
          <Stack.Screen name="settings/edit-profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings/account" />
          <Stack.Screen name="settings/legal" />
          <Stack.Screen name="edit/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="create/literature" options={{ presentation: 'modal' }} />
          <Stack.Screen name="notifications-stack/[id]" />
          <Stack.Screen name="create/status" options={{ presentation: 'modal' }} />
          <Stack.Screen name="create/journal" options={{ presentation: 'modal' }} />
          <Stack.Screen name="create/artwork" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="lightbox"
            options={{
              presentation: 'transparentModal',
              animation: 'fade',
              headerShown: false,
              gestureEnabled: false,
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={status !== 'authenticated'}>
          <Stack.Screen name="login" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
