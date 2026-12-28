import { Redirect, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { currentSport } from '@/ui/current-sport';
import { welcomePending } from '@/ui/first-time';
import { tabBarOptions, tabOptions } from '@/ui/tab-options';
import { WithTopBar } from '@/ui/top-bar';

// Hoy queda en el centro y es donde abre la app; a la izquierda lo de planear, a la derecha lo de ver.
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  // La app abre en el último deporte que se usó; solo al abrir, no al volver a Gym desde el menú.
  const [elsewhere] = useState(() => path === '/' && currentSport() !== 'gym');
  const [firstTime] = useState(welcomePending);
  if (firstTime) return <Redirect href="/bienvenida" />;
  if (elsewhere) return <Redirect href="/registrar" />;
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={tabBarOptions(c, insets.bottom)}
      screenLayout={({ children, route }) => (
        <WithTopBar sport="gym" raised={route.name === 'index'}>
          {children}
        </WithTopBar>
      )}>
      <Tabs.Screen name="semana" options={tabOptions(t.tabs.week, 'week', c)} />
      <Tabs.Screen name="rutinas" options={tabOptions(t.tabs.routines, 'routines', c)} />
      <Tabs.Screen name="index" options={tabOptions(t.tabs.today, 'today', c)} />
      <Tabs.Screen name="progreso" options={tabOptions(t.tabs.progress, 'progress', c)} />
      <Tabs.Screen name="ejercicios" options={tabOptions(t.tabs.exercises, 'exercises', c)} />
    </Tabs>
  );
}
