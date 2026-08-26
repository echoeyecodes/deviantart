import { useLocalSearchParams } from 'expo-router';

import { DeviationPager } from '@/features/deviation-detail/deviation-pager';
import { parseFeedParams } from '@/features/deviations/deviation-navigation';

export default function DeviationRoute() {
  const params = useLocalSearchParams<{ id: string; kind?: string; param?: string; index?: string }>();
  return <DeviationPager deviationId={params.id} position={parseFeedParams(params)} />;
}
