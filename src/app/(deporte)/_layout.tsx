// Pestañas de los deportes que se anotan por salidas (Running, Ciclismo…). Todos comparten estas pantallas.
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { StatusShade, tabBarOptions, tabOptions } from '@/ui/tab-options';

export const unstable_settings = { initialRouteName: 'registrar' };

export default function SportTabsLayout() {
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={tabBarOptions(c, insets.bottom)}
      screenLayout={({ children }) => (
        <>
          {children}
          <StatusShade />
        </>
      )}>
      <Tabs.Screen name="registrar" options={tabOptions(t.sports.tabs.log, 'route', c)} />
      <Tabs.Screen name="salidas" options={tabOptions(t.sports.tabs.history, 'history', c)} />
      <Tabs.Screen name="avance" options={tabOptions(t.tabs.progress, 'progress', c)} />
    </Tabs>
  );
}
