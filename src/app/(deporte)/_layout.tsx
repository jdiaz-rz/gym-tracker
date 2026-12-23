// Pestañas de los deportes que se anotan por salidas (Running, Ciclismo…). Todos comparten estas pantallas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

export const unstable_settings = { initialRouteName: 'registrar' };

export default function SportTabsLayout() {
  const c = useTheme();
  const t = useT();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.textFaint,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.border },
        tabBarLabelStyle: { fontWeight: '700' },
      }}>
      <Tabs.Screen
        name="registrar"
        options={{
          title: t.sports.tabs.log,
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="salidas"
        options={{
          title: t.sports.tabs.history,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="avance"
        options={{
          title: t.tabs.progress,
          tabBarIcon: ({ color, size }) => <Ionicons name="trending-up-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
