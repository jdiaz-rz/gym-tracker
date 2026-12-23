// Guardar, siempre a la vista al pie de una pantalla de editar.
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, Txt } from '@/ui/primitives';
import { REST_BAR_HEIGHT } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';

export function SaveBar({
  disabled,
  note,
  warn,
  onSave,
}: {
  disabled: boolean;
  /** Qué falta, o que todavía no se ha guardado. */
  note: string;
  warn: boolean;
  onSave: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  // La barra del descanso flota al pie: con ella encendida, Guardar sube para que no lo tape.
  const { timer } = useRestTimer();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.background }}>
      <View
        style={[
          contentWidth,
          {
            padding: space.md,
            paddingBottom: insets.bottom + space.md + (timer ? REST_BAR_HEIGHT : 0),
            gap: space.sm,
          },
        ]}>
        <Button title={t.common.save} disabled={disabled} onPress={onSave} />
        <Txt variant="small" muted style={{ textAlign: 'center', color: warn ? c.warning : c.textMuted }}>
          {note}
        </Txt>
      </View>
    </View>
  );
}
