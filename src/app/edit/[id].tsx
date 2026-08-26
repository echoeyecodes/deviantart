import { useLocalSearchParams } from 'expo-router';

import { EditDeviationScreen } from '@/features/create/edit-deviation-screen';

export default function EditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditDeviationScreen deviationId={id} />;
}
