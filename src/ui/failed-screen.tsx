// Lo que sale cuando algo falla, en vez de una pantalla en blanco o de que se cierre la app. `ScreenFailed` reemplaza solo la
// pantalla que falló (lo demás sigue: el descanso, la salida que se graba); `AppFailed`, toda la app.
import { type ErrorBoundaryProps, router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { currentSport } from '@/ui/current-sport';
import { Icon } from '@/ui/icon';
import { Button, ScreenTitle, Txt } from '@/ui/primitives';

export function ScreenFailed({ error, retry }: ErrorBoundaryProps) {
  const k = useT().failed;
  const home = currentSport() === 'gym' ? '/' : '/registrar';
  // Si lo que falló es el inicio, volver a él no sirve: se ofrece Ajustes, que es donde se guarda una copia.
  const atHome = usePathname() === home;
  return (
    <Failed error={error} text={k.screen} more={atHome ? k.settingsWhy : undefined}>
      <Button title={k.retry} onPress={retry} />
      <Button
        kind="secondary"
        title={atHome ? k.settings : k.home}
        onPress={() => (atHome ? router.push('/ajustes') : router.dismissTo(home))}
      />
    </Failed>
  );
}

/** Falló antes de tener pantallas, o en lo que está en todas: aquí no se puede navegar. */
export function AppFailed({ error, retry }: ErrorBoundaryProps) {
  const k = useT().failed;
  return (
    <Failed error={error} text={k.app} more={k.appNext}>
      <Button title={k.retry} onPress={retry} />
    </Failed>
  );
}

function Failed({ error, text, more, children }: { error: Error; text: string; more?: string; children: ReactNode }) {
  const c = useTheme();
  const k = useT().failed;
  const insets = useSafeAreaInsets();
  // Se puede lanzar cualquier cosa, no solo un Error.
  const why = String((error as Error | null)?.message ?? error);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingTop: insets.top + space.xl,
        paddingBottom: insets.bottom + space.xl,
      }}>
      <View style={[contentWidth, { paddingHorizontal: space.xl, gap: space.lg }]}>
        <Icon name="urgent" size={44} />
        <ScreenTitle>{k.title}</ScreenTitle>
        <Txt>{text}</Txt>
        {more ? <Txt muted>{more}</Txt> : null}
        <View style={{ gap: space.md }}>{children}</View>
        <Txt variant="small" muted selectable numberOfLines={4}>
          {k.detail(why)}
        </Txt>
      </View>
    </ScrollView>
  );
}
