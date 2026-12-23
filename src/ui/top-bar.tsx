// Línea superior de las pestañas: el menú de deportes, una acción opcional de la pestaña (p. ej. "Nuevo ejercicio") y
// el botón de Ajustes, siempre en el mismo sitio. Debajo, una etiqueta opcional (p. ej. la fecha en Hoy).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { SportId } from '@/domain/sports';
import { font, radius, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SportMenu } from '@/ui/sport-menu';

const ICON = 22;
const BADGE = 30;

type Action = { label: string; onPress: () => void };

export function TopBar({ label, action, sport = 'gym' }: { label?: string; action?: Action; sport?: SportId }) {
  const c = useTheme();
  const t = useT();
  const bar = (
    <View
      style={{
        minHeight: font.label.lineHeight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <SportMenu current={sport} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
        {action ? (
          <IconButton label={action.label} onPress={action.onPress}>
            <View
              style={{
                width: BADGE,
                height: BADGE,
                borderRadius: radius.pill,
                backgroundColor: c.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="add" size={ICON} color={c.onAccent} />
            </View>
          </IconButton>
        ) : null}
        <IconButton label={t.titles.settings} onPress={() => router.push('/ajustes')}>
          <Ionicons name="settings-outline" size={ICON} color={c.textMuted} />
        </IconButton>
      </View>
    </View>
  );
  if (!label) return bar;
  return (
    <View style={{ gap: space.lg }}>
      {bar}
      <Txt variant="label" muted>
        {label}
      </Txt>
    </View>
  );
}

function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        // El botón mide 48 de alto pero no empuja la línea: se superpone arriba y abajo.
        marginVertical: -(touch - font.label.lineHeight) / 2,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      {children}
    </Pressable>
  );
}
