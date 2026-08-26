import { Drawer } from 'expo-router/drawer';
import { useWindowDimensions } from 'react-native';

import { useTheme } from '@/design/theme-context';
import { Sidebar } from '@/features/navigation/sidebar';

export default function DrawerLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  return (
    <Drawer
      drawerContent={(props) => <Sidebar navigation={props.navigation} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        swipeEdgeWidth: 40,
        drawerStyle: { backgroundColor: colors.bg.primary, width: Math.min(320, width * 0.84) },
        overlayColor: colors.overlay,
      }}
    >
      <Drawer.Screen name="(tabs)" />
    </Drawer>
  );
}
