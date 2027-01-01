import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { loadAsync } from 'expo-font';
import { type SQLiteDatabase, SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

// Se carga con la app para que el GPS pueda entregar puntos con la pantalla apagada.
import '@/gps/recorder';
import { migrate } from '@/db/migrations';
import { needsWelcome } from '@/db/welcome';
import { deviceLang, setLang, useT } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { FONT_FAMILY, useTheme } from '@/theme';
import { recallScheme } from '@/theme/remember';
import { setWelcome } from '@/ui/first-time';
import { useAutoBackup } from '@/ui/auto-backup';
import { useCloud } from '@/ui/cloud-sync';
import { useWatchSync } from '@/ui/watch-sync';
import { AppFailNotice } from '@/ui/fail-notice';
import { noteTouch } from '@/ui/fail-watch';
import { AppFailed, ScreenFailed } from '@/ui/failed-screen';
import { KeyboardSpace } from '@/ui/keyboard-space';
import { loadChoices } from '@/ui/load-choices';
import { NewsSheet } from '@/ui/news';
import { Opening } from '@/ui/opening';
import { useReminders } from '@/ui/plan-reminders';
import { RestBar } from '@/ui/rest-bar';
import { RestTimerProvider } from '@/ui/rest-timer';
import { SHARING_MS, forgetSharedCopies } from '@/ui/backup-files';
import { barOf } from '@/ui/screen-bar';
import { BehindConsent, ConsentGate } from '@/ui/consent-gate';
import { checkConsent } from '@/ui/privacy-gate';
import { ScreenHeader } from '@/ui/screen-header';
import { useWidget } from '@/ui/widget-sync';

recallScheme();

/** La que falle en cualquier parte de la app se cambia por «Algo falló»; si falla la app entera, `AppFailed`. */
export const unstable_settings = { screenErrorBoundary: ScreenFailed };
export { AppFailed as ErrorBoundary };

/** Prepara la base y la letra, y mira el idioma, el tema, el último deporte y si toca la bienvenida antes de mostrar la primera pantalla. */
async function init(db: SQLiteDatabase) {
  try {
    await Promise.all([migrate(db), loadAsync({ [FONT_FAMILY]: require('../../assets/fonts/Archivo.ttf') })]);
    await loadChoices(db);
  } catch (e) {
    // Sin saber qué idioma eligió, el aviso de que algo falló sale en el del celular.
    setLang(deviceLang());
    throw e;
  }
  setWelcome(await needsWelcome(db));
  await checkConsent(db);
  forgetSharedCopies(SHARING_MS);
}

/** Necesita la base y la navegación: por eso va adentro. */
function Background() {
  useReminders();
  useAutoBackup();
  useCloud();
  useWatchSync();
  useWidget();
  return null;
}

export default function RootLayout() {
  const c = useTheme();
  const t = useT();
  const base = c.light ? DefaultTheme : DarkTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accent,
      background: c.background,
      card: c.background,
      text: c.text,
      border: c.border,
      notification: c.accent,
    },
  };

  return (
    <>
      <SQLiteProvider databaseName="gym.db" onInit={init}>
        <RestTimerProvider>
          <ThemeProvider value={navTheme}>
            <StatusBar style={c.light ? 'dark' : 'light'} />
            <View style={{ flex: 1 }} onTouchStart={noteTouch}>
              <BehindConsent>
                <KeyboardSpace>
                  <Stack
                    screenOptions={{
                      header: (props) => <ScreenHeader {...props} />,
                      ...(IPHONE ? barOf(c.light) : null),
                    }}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="(deporte)" options={{ headerShown: false }} />
                    <Stack.Screen name="hoy" options={{ headerShown: false, animation: 'none' }} />
                    <Stack.Screen name="todo" options={{ headerShown: false }} />
                    <Stack.Screen name="bienvenida" options={{ headerShown: false }} />
                    <Stack.Screen name="salida" options={{ title: '' }} />
                    <Stack.Screen name="widget" options={{ title: '' }} />
                    <Stack.Screen name="plan" options={{ title: t.plan.title }} />
                    <Stack.Screen name="grabar" options={{ title: '' }} />
                    <Stack.Screen name="recorrido/[id]" options={{ title: '' }} />
                    <Stack.Screen name="ruta" options={{ title: t.routeFile.title }} />
                    <Stack.Screen name="mapa/[id]" options={{ headerShown: false }} />
                    <Stack.Screen name="imagen/[id]" options={{ title: '' }} />
                    <Stack.Screen name="imagen-gym/[cual]" options={{ title: '' }} />
                    <Stack.Screen name="imagen-nivel" options={{ title: '' }} />
                    <Stack.Screen name="dia/[id]" options={{ title: '' }} />
                    <Stack.Screen name="ejercicio/[id]" options={{ title: '' }} />
                    <Stack.Screen name="sesion/[id]" options={{ title: '' }} />
                    <Stack.Screen name="resumen" options={{ headerShown: false }} />
                    <Stack.Screen name="mes/[mes]" options={{ headerShown: false }} />
                    <Stack.Screen name="anio/[anio]" options={{ headerShown: false }} />
                    <Stack.Screen name="menos" options={{ title: t.short.open }} />
                    <Stack.Screen name="avisos" options={{ title: t.notices.title }} />
                    <Stack.Screen name="intervalos" options={{ title: t.intervals.title }} />
                    <Stack.Screen name="medidas" options={{ title: t.bodyLog.measures }} />
                    <Stack.Screen name="fotos" options={{ title: t.bodyLog.photos }} />
                    <Stack.Screen name="nivel" options={{ title: t.level.title }} />
                    <Stack.Screen name="logros" options={{ title: t.achievements.page }} />
                    <Stack.Screen name="titulo" options={{ headerShown: false, animation: 'fade' }} />
                    <Stack.Screen name="ajustes" options={{ title: t.titles.settings }} />
                    <Stack.Screen name="ajuste/[seccion]" options={{ title: '' }} />
                    <Stack.Screen name="cuenta" options={{ headerShown: false }} />
                    <Stack.Screen name="codigo" options={{ title: t.account.code.title }} />
                    <Stack.Screen name="copia/index" options={{ title: t.settings.groups.backup }} />
                    <Stack.Screen name="copia/exportar" options={{ title: t.backup.export }} />
                    <Stack.Screen name="copia/importar" options={{ headerShown: false }} />
                    <Stack.Screen name="copia/clave" options={{ title: t.backupLock.new }} />
                    <Stack.Screen name="copia/carpeta" options={{ title: t.autoBackup.folder }} />
                    <Stack.Screen name="problema" options={{ title: t.problem.title }} />
                    <Stack.Screen name="novedades" options={{ title: t.news.title }} />
                    <Stack.Screen name="politica" options={{ title: t.privacy.legal.title }} />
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
                    <Stack.Screen name="dibujo/[variante]" options={{ title: t.titles.drawing }} />
                    <Stack.Screen name="meta" options={{ title: t.titles.goal }} />
                    <Stack.Screen
                      name="foto/[id]"
                      options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
                    />
                    {/* En iPhone «modal» es una tarjeta más baja: quedaba un hueco arriba y tapaba la barra del descanso. */}
                    <Stack.Screen
                      name="ejercicio/nuevo"
                      options={{ title: t.titles.newExercise, presentation: IPHONE ? 'card' : 'modal' }}
                    />
                  </Stack>
                </KeyboardSpace>
                <RestBar />
              </BehindConsent>
              <ConsentGate />
              <AppFailNotice />
            </View>
            <Background />
            <NewsSheet />
          </ThemeProvider>
        </RestTimerProvider>
      </SQLiteProvider>
      <Opening />
    </>
  );
}
