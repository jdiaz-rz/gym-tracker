// El marco de las pantallas de Cambiar día: título (con el cuerpo del día si lo hay), explicación, contenido y pie fijo.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Muscle } from '@/domain/anatomy';
import type { Routine } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_HEIGHT } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';

export function ChangePage({
  title,
  day,
  text,
  footer,
  children,
}: {
  title: string;
  /** El día del que se habla, con sus músculos al lado del título. */
  day?: { name: string; detail: string; warn?: boolean; lit: Set<Muscle> };
  text?: string;
  /** Siempre a la vista, al pie. */
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { timer } = useRestTimer();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={[
          contentWidth,
          { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl, gap: space.md },
        ]}>
        {day ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <ScreenTitle room={200}>{title}</ScreenTitle>
              <Txt variant="subheading" style={{ marginTop: space.md }}>
                {day.name}
              </Txt>
              <Txt variant="small" style={{ color: day.warn ? c.warning : c.textMuted }}>
                {day.detail}
              </Txt>
            </View>
            <BodyPair lit={day.lit} width={46} gap={10} />
          </View>
        ) : (
          <ScreenTitle>{title}</ScreenTitle>
        )}
        {text ? <Txt muted>{text}</Txt> : null}
        {children}
      </ScrollView>
      {footer ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.background }}>
          <View
            style={[
              contentWidth,
              { padding: space.md, paddingBottom: insets.bottom + space.md + (timer ? REST_BAR_HEIGHT : 0) },
            ]}>
            {footer}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function nameOfDay(routine: Routine, dayId: string): string {
  return routine.days.find((d) => d.id === dayId)?.name ?? '';
}

/** Vuelve a Hoy tras aplicar un cambio (aunque la pantalla se haya abierto directo, sin historial). */
export function finishChange() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
