// Línea superior de las pestañas: una etiqueta opcional (p. ej. la fecha en Hoy), una acción opcional de la
// pestaña (p. ej. "Nuevo ejercicio") y el botón de Ajustes, siempre en el mismo sitio en todas las pestañas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { font, radius, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const ICON = 22;
const BADGE = 30;

type Action = { label: string; onPress: () => void };

export function TopBar({ label, action }: { label?: string; action?: Action }) {
  const c = useTheme();
  const t = useT();
  return (
    <View
      style={{
        minHeight: font.label.lineHeight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Txt variant="label" muted>
        {label ?? ''}
      </Txt>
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
