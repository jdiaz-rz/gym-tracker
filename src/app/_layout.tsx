import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

import { migrate } from '@/db/migrations';
import { useTheme } from '@/theme';
import { RestBar } from '@/ui/rest-bar';
import { RestTimerProvider } from '@/ui/rest-timer';

export default function RootLayout() {
  const c = useTheme();
  const navTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: c.accent,
      background: c.background,
      card: c.background,
      text: c.text,
      border: c.border,
      notification: c.accent,
    },
  };

  return (
    <SQLiteProvider databaseName="gym.db" onInit={migrate}>
      <RestTimerProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerTintColor: c.text, headerShadowVisible: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="dia/[id]" options={{ title: '' }} />
            <Stack.Screen name="ejercicio/[id]" options={{ title: '' }} />
            <Stack.Screen name="sesion/[id]" options={{ title: '' }} />
            <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
            <Stack.Screen name="ajuste/[seccion]" options={{ title: '' }} />
            <Stack.Screen name="cambiar-dia" options={{ title: 'Cambiar día' }} />
            <Stack.Screen name="editar-hoy" options={{ title: 'Editar hoy' }} />
            <Stack.Screen name="editar-dia/[id]" options={{ title: 'Editar día' }} />
            <Stack.Screen name="mis-rutinas" options={{ title: 'Mis rutinas' }} />
            <Stack.Screen name="usar-dia-guardado" options={{ title: 'Hacer un día guardado' }} />
            <Stack.Screen name="editar-rutina/[id]" options={{ title: '' }} />
            <Stack.Screen name="progreso/[id]" options={{ title: '' }} />
            <Stack.Screen name="calendario/[anio]" options={{ title: 'Calendario' }} />
            <Stack.Screen name="historial/[fecha]" options={{ title: '' }} />
            <Stack.Screen name="meta" options={{ title: 'Meta' }} />
            <Stack.Screen
              name="foto/[id]"
              options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
            />
            <Stack.Screen name="ejercicio/nuevo" options={{ title: 'Nuevo ejercicio', presentation: 'modal' }} />
          </Stack>
          <RestBar />
        </ThemeProvider>
      </RestTimerProvider>
    </SQLiteProvider>
  );
}
