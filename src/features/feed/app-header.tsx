import { useNavigation } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/design/components/button';
import { Icon } from '@/design/components/icon';
import { IconButton } from '@/design/components/icon-button';
import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { useCreateSheet } from '@/features/create/create-sheet';

export const APP_HEADER_HEIGHT = 56;

/** Home header: menu, logo, submit. */
export function AppHeader() {
  const navigation = useNavigation();
  const openCreate = useCreateSheet();
  return (
    <View style={styles.row}>
      <IconButton name="menu" label="Menu" size={26} onPress={() => navigation.dispatch({ type: 'OPEN_DRAWER' })} />
      <View style={styles.brand}>
        <Icon name="logo" size={30} tone="brand" />
        <Text variant="title">DeviantArt</Text>
      </View>
      <View style={styles.spacer} />
      <Button.Root variant="brand" size="sm" onPress={openCreate} style={styles.submit} haptic>
        <Button.Icon name="plus" size={22} />
      </Button.Root>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, height: APP_HEADER_HEIGHT, gap: space.xs },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.xs },
  spacer: { flex: 1 },
  submit: { paddingHorizontal: space.lg, marginRight: space.sm },
});
