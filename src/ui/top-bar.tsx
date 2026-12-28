// La barra de arriba de las pestañas: el menú de deportes, los avisos y Ajustes. Va fuera de lo que se desliza, para
// que siempre esté a la mano.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { ZoneContext, contentWidth, space, touch, useTheme } from '@/theme';
import { NoticeBell } from '@/ui/notice-bell';
import { IconButton } from '@/ui/primitives';
import { type MenuId, SportMenu } from '@/ui/sport-menu';

/** `raised`: en Hoy sigue el color de su encabezado. */
export function WithTopBar({ sport, raised, children }: { sport: MenuId; raised?: boolean; children: ReactNode }) {
  const c = useTheme();
  const t = useT();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ZoneContext value={raised ? 'card' : 'page'}>
        <View
          style={{
            paddingTop: top + space.sm,
            paddingBottom: space.xs,
            backgroundColor: raised ? c.surface : c.background,
          }}>
          <View
            style={[
              contentWidth,
              {
                minHeight: touch,
                paddingLeft: space.xl,
                paddingRight: space.xl - space.md,
                flexDirection: 'row',
                alignItems: 'center',
              },
            ]}>
            <SportMenu current={sport} />
            <View style={{ flex: 1 }} />
            <NoticeBell />
            <IconButton icon="settings" label={t.titles.settings} onPress={() => router.push('/ajustes')} />
          </View>
        </View>
      </ZoneContext>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
