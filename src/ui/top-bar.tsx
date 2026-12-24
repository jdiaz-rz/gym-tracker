// Línea superior de las pestañas: el menú de deportes, una acción opcional de la pestaña (p. ej. "Nuevo ejercicio") y
// el botón de Ajustes, siempre en el mismo sitio. `label` va junto al menú (p. ej. la fecha en Hoy).
import { router } from 'expo-router';
import { View } from 'react-native';

import type { SportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import type { IconName } from '@/ui/icon';
import { IconButton, Txt } from '@/ui/primitives';
import { SportMenu } from '@/ui/sport-menu';

type Action = { icon: IconName; label: string; onPress: () => void };

export function TopBar({ label, action, sport = 'gym' }: { label?: string; action?: Action; sport?: SportId }) {
  const c = useTheme();
  const t = useT();
  return (
    <View
      style={{ minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: space.md, marginRight: -space.md }}>
      <SportMenu current={sport} />
      <Txt numberOfLines={1} style={{ flex: 1, color: c.textSoft }}>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row' }}>
        {action ? (
          <View style={{ marginRight: space.xs, borderRadius: touch / 2, backgroundColor: c.accent }}>
            <IconButton icon={action.icon} label={action.label} color={c.onAccent} onPress={action.onPress} />
          </View>
        ) : null}
        <IconButton icon="settings" label={t.titles.settings} onPress={() => router.push('/ajustes')} />
      </View>
    </View>
  );
}
