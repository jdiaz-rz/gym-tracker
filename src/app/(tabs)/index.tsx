import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentWidth, space, useTheme } from '@/theme';
import { AccentBar, Card, Txt } from '@/ui/primitives';

// Pantalla "Hoy". La rutina del día llega en la función 2.
export default function TodayScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const today = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + space.lg, paddingHorizontal: space.lg }}>
      <View style={contentWidth}>
        <Txt variant="label" muted>
          {today}
        </Txt>
        <Txt variant="title" style={{ marginTop: space.xs }}>
          Hoy
        </Txt>
        <View style={{ marginTop: space.sm }}>
          <AccentBar />
        </View>
        <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.sm }}>
          <Txt variant="heading">Tu rutina aparecerá aquí</Txt>
          <Txt muted>
            En el siguiente paso cargamos la rutina Arnold Split y esta pantalla te mostrará los ejercicios del día.
          </Txt>
        </Card>
      </View>
    </View>
  );
}
