import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { currentSport } from '@/ui/current-sport';

// Hoy queda en el centro y es donde abre la app; a la izquierda lo de planear, a la derecha lo de ver.
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const c = useTheme();
  const t = useT();
  const path = usePathname();
  // La app abre en el último deporte que se usó; solo al abrir, no al volver a Gym desde el menú.
  const [elsewhere] = useState(() => path === '/' && currentSport() !== 'gym');
  if (elsewhere) return <Redirect href="/registrar" />;
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        // Con el teclado abierto las pestañas solo quitarían espacio.
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.textFaint,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.border },
        tabBarLabelStyle: { fontWeight: '700' },
      }}>
      <Tabs.Screen
        name="semana"
        options={{
          title: t.tabs.week,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="rutinas"
        options={{
          title: t.tabs.routines,
          tabBarIcon: ({ color, size }) => <Ionicons name="list-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.today,
          tabBarIcon: ({ color, size }) => <Ionicons name="today-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: t.tabs.progress,
          tabBarIcon: ({ color, size }) => <Ionicons name="trending-up-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="ejercicios"
        options={{
          title: t.tabs.exercises,
          tabBarIcon: ({ color, size }) => <Ionicons name="barbell-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
