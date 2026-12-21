import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { type SQLiteDatabase, SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

import { translateNewRoutine } from '@/db/factory-names';
import { migrate } from '@/db/migrations';
import { ARNOLD_SPLIT } from '@/db/routine-seed';
import { getSetting } from '@/db/settings';
import { currentLang, parseLangChoice, resolveLang, setLang, useT } from '@/i18n';
import { useTheme } from '@/theme';
import { RestBar } from '@/ui/rest-bar';
import { RestTimerProvider } from '@/ui/rest-timer';

/** Prepara la base y elige el idioma antes de mostrar la primera pantalla. */
async function init(db: SQLiteDatabase) {
  const isNew = await migrate(db);
  setLang(resolveLang(parseLangChoice(await getSetting(db, 'language'))));
  // Una instalación nueva en otro idioma trae la rutina de ejemplo en ese idioma; una ya en uso no se toca.
  if (isNew) await translateNewRoutine(db, ARNOLD_SPLIT.id, currentLang());
}

export default function RootLayout() {
  const c = useTheme();
  const t = useT();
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
    <SQLiteProvider databaseName="gym.db" onInit={init}>
      <RestTimerProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerTintColor: c.text, headerShadowVisible: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="dia/[id]" options={{ title: '' }} />
            <Stack.Screen name="ejercicio/[id]" options={{ title: '' }} />
            <Stack.Screen name="sesion/[id]" options={{ title: '' }} />
            <Stack.Screen name="ajustes" options={{ title: t.titles.settings }} />
            <Stack.Screen name="ajuste/[seccion]" options={{ title: '' }} />
            <Stack.Screen name="cambiar-dia" options={{ title: t.titles.changeDay }} />
            <Stack.Screen name="editar-hoy" options={{ title: t.titles.editToday }} />
            <Stack.Screen name="editar-dia/[id]" options={{ title: t.titles.editDay }} />
            <Stack.Screen name="mis-rutinas" options={{ title: t.titles.myRoutines }} />
            <Stack.Screen name="usar-dia-guardado" options={{ title: t.titles.useSavedDay }} />
            <Stack.Screen name="editar-rutina/[id]" options={{ title: '' }} />
            <Stack.Screen name="progreso/[id]" options={{ title: '' }} />
            <Stack.Screen name="calendario/[anio]" options={{ title: t.titles.calendar }} />
            <Stack.Screen name="historial/[fecha]" options={{ title: '' }} />
            <Stack.Screen name="meta" options={{ title: t.titles.goal }} />
            <Stack.Screen
              name="foto/[id]"
              options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
            />
            <Stack.Screen name="ejercicio/nuevo" options={{ title: t.titles.newExercise, presentation: 'modal' }} />
          </Stack>
          <RestBar />
        </ThemeProvider>
      </RestTimerProvider>
    </SQLiteProvider>
  );
}
