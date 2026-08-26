import { useLocalSearchParams } from 'expo-router';

import { parseFeedParams } from '@/features/deviations/deviation-navigation';
import { LightboxScreen } from '@/features/lightbox/lightbox-screen';

export default function LightboxRoute() {
  const params = useLocalSearchParams<{ id: string; kind?: string; param?: string; index?: string }>();
  return <LightboxScreen deviationId={params.id} position={parseFeedParams(params)} />;
}
