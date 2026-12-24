import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { loadAsync } from 'expo-font';
import { type SQLiteDatabase, SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

// Se carga con la app para que el GPS pueda entregar puntos con la pantalla apagada.
import '@/gps/recorder';
import { migrate } from '@/db/migrations';
import { getSport } from '@/db/outings';
import { getSetting } from '@/db/settings';
import { parseLangChoice, resolveLang, setLang, useT } from '@/i18n';
import { FONT_FAMILY, useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';
import { KeyboardSpace } from '@/ui/keyboard-space';
import { RestBar } from '@/ui/rest-bar';
import { RestTimerProvider } from '@/ui/rest-timer';
import { ScreenHeader } from '@/ui/screen-header';

/** Prepara la base y la letra, y elige el idioma y el último deporte antes de mostrar la primera pantalla. */
async function init(db: SQLiteDatabase) {
  await Promise.all([migrate(db), loadAsync({ [FONT_FAMILY]: require('../../assets/fonts/Archivo.ttf') })]);
  setLang(resolveLang(parseLangChoice(await getSetting(db, 'language'))));
  setSport(await getSport(db));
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
          <KeyboardSpace>
            <Stack screenOptions={{ header: (props) => <ScreenHeader {...props} /> }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="(deporte)" options={{ headerShown: false }} />
              <Stack.Screen name="salida" options={{ title: '' }} />
              <Stack.Screen name="grabar" options={{ title: '' }} />
              <Stack.Screen name="recorrido/[id]" options={{ title: '' }} />
              <Stack.Screen name="imagen/[id]" options={{ title: '' }} />
              <Stack.Screen name="dia/[id]" options={{ title: '' }} />
              <Stack.Screen name="ejercicio/[id]" options={{ title: '' }} />
              <Stack.Screen name="sesion/[id]" options={{ title: '' }} />
              <Stack.Screen name="resumen" options={{ headerShown: false }} />
              <Stack.Screen name="ajustes" options={{ title: t.titles.settings }} />
              <Stack.Screen name="ajuste/[seccion]" options={{ title: '' }} />
              <Stack.Screen name="cambiar-dia" options={{ title: t.titles.changeDay }} />
              <Stack.Screen name="editar-hoy" options={{ title: t.titles.editToday }} />
              <Stack.Screen name="editar-dia/[id]" options={{ title: t.titles.editDay }} />
              <Stack.Screen name="ejemplos" options={{ title: '' }} />
              <Stack.Screen name="rutina-ia" options={{ title: t.titles.aiRoutine }} />
              <Stack.Screen name="usar-dia-guardado" options={{ title: t.titles.useSavedDay }} />
              <Stack.Screen name="editar-rutina/[id]" options={{ title: '' }} />
              <Stack.Screen name="calendario/[anio]" options={{ title: t.titles.calendar }} />
              <Stack.Screen name="calendario-salidas/[anio]" options={{ title: t.titles.calendar }} />
              <Stack.Screen name="historial/[fecha]" options={{ title: '' }} />
              <Stack.Screen name="molestia" options={{ title: '' }} />
              <Stack.Screen name="indicacion" options={{ title: t.titles.indication }} />
              <Stack.Screen name="meta" options={{ title: t.titles.goal }} />
              <Stack.Screen
                name="foto/[id]"
                options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
              />
              <Stack.Screen name="ejercicio/nuevo" options={{ title: t.titles.newExercise, presentation: 'modal' }} />
            </Stack>
          </KeyboardSpace>
          <RestBar />
        </ThemeProvider>
      </RestTimerProvider>
    </SQLiteProvider>
  );
}
