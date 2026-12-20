// Línea superior de las pestañas: una etiqueta opcional (p. ej. la fecha en Hoy) y el botón de Ajustes,
// siempre en el mismo sitio en todas las pestañas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { font, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function TopBar({ label }: { label?: string }) {
  const c = useTheme();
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ajustes"
        onPress={() => router.push('/ajustes')}
        hitSlop={8}
        style={({ pressed }) => ({
          width: touch,
          height: touch,
          // El botón mide 48 de alto pero no empuja la línea: se superpone arriba y abajo.
          marginVertical: -(touch - font.label.lineHeight) / 2,
          marginRight: -space.md,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.6 : 1,
        })}>
        <Ionicons name="settings-outline" size={22} color={c.textMuted} />
      </Pressable>
    </View>
  );
}
