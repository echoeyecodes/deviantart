import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { useEffect, useState } from 'react';

let started = false;

/** Feeds device reachability into React Query's online manager. */
export function startConnectivityTracking() {
  if (started) return;
  started = true;
  void Network.getNetworkStateAsync().then((state) => onlineManager.setOnline(state.isInternetReachable ?? state.isConnected ?? true));
  Network.addNetworkStateListener((state) => onlineManager.setOnline(state.isInternetReachable ?? state.isConnected ?? true));
}

export function useIsOnline(): boolean {
  const [online, setOnline] = useState(onlineManager.isOnline());
  useEffect(() => onlineManager.subscribe(setOnline), []);
  return online;
}
