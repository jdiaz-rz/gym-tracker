// Lo que sale cuando algo falla, en vez de una pantalla en blanco o de que se cierre la app. `ScreenFailed` reemplaza solo la
// pantalla que falló (lo demás sigue: el descanso, la salida que se graba); `AppFailed`, toda la app.
import { type ErrorBoundaryProps, router, usePathname } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { currentSport } from '@/ui/current-sport';
import { noteError, whyOf } from '@/ui/fail-watch';
import { KeyboardSpace } from '@/ui/keyboard-space';
import { Sure, TextButton } from '@/ui/pieces';
import { Button, ScreenTitle, Txt } from '@/ui/primitives';
import { ProblemForm } from '@/ui/problem-form';
import { BrokenShield } from '@/ui/shield';

export function ScreenFailed({ error, retry }: ErrorBoundaryProps) {
  const t = useT();
  const k = t.failed;
  const gym = currentSport() === 'gym';
  const home = gym ? '/' : '/registrar';
  // Si lo que falló es el inicio, volver a él no sirve: se ofrece Ajustes, que es donde se guarda una copia.
  const atHome = usePathname() === home;
  return (
    <Failed error={error} {...k.screen} more={atHome ? k.settingsWhy : undefined}>
      <Button title={k.retry} onPress={retry} />
      <Button
        kind="secondary"
        title={k.goTo(atHome ? t.titles.settings : gym ? t.tabs.today : t.sports.tabs.log)}
        onPress={() => (atHome ? router.push('/ajustes') : router.dismissTo(home))}
      />
      <TextButton title={t.problem.tell} onPress={() => router.push('/problema')} />
    </Failed>
  );
}

/** Falló antes de tener pantallas, o en lo que está en todas: aquí no se puede navegar. */
export function AppFailed({ error, retry }: ErrorBoundaryProps) {
  const t = useT();
  const k = t.failed;
  const [telling, setTelling] = useState(false);
  return (
    <KeyboardSpace>
      <Failed error={error} {...k.app}>
        <Button title={k.retry} onPress={retry} />
        {telling ? (
          <View style={{ marginHorizontal: space.md }}>
            <ProblemForm />
          </View>
        ) : (
          <TextButton title={t.problem.tell} onPress={() => setTelling(true)} />
        )}
      </Failed>
    </KeyboardSpace>
  );
}

function Failed({
  error,
  title,
  text,
  safe,
  more,
  children,
}: {
  error: Error;
  title: string;
  text: string;
  /** Lo que no se perdió. */
  safe: string;
  more?: string;
  children: ReactNode;
}) {
  const c = useTheme();
  const k = useT().failed;
  const insets = useSafeAreaInsets();
  useEffect(() => noteError(error), [error]);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          flexGrow: 1,
          paddingHorizontal: space.xl,
          paddingTop: insets.top + space.xxl,
          paddingBottom: insets.bottom + space.lg,
        },
      ]}>
      <View style={{ marginVertical: 'auto', paddingBottom: space.xl }}>
        <BrokenShield height={112} />
        <ScreenTitle style={{ marginTop: 28 }}>{title}</ScreenTitle>
        <Txt style={{ marginTop: space.md, marginBottom: 20, color: c.textSoft }}>{text}</Txt>
        <Sure>{safe}</Sure>
        {more ? (
          <Txt muted style={{ marginTop: space.lg }}>
            {more}
          </Txt>
        ) : null}
      </View>
      <View style={{ marginHorizontal: -space.md, gap: space.sm }}>{children}</View>
      <Txt variant="small" muted selectable numberOfLines={4} style={{ marginTop: 6 }}>
        {k.detail(whyOf(error))}
      </Txt>
    </ScrollView>
  );
}
