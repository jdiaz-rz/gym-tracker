// Al grabar una salida: con el ahorro de batería prendido, el celular apaga el GPS cuando se apaga la pantalla.
import { useEffect, useState } from 'react';
import { Linking, type StyleProp, View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';

import { RestAlarm } from '../../modules/rest-alarm';

const sleeps = () => RestAlarm?.gpsSleeps?.() ?? false;
/** Se puede quitar desde el panel del celular sin salir de la app: se vuelve a mirar cada tanto. */
const LOOK_MS = 3000;

const openSaver = () =>
  Linking.sendIntent('android.settings.BATTERY_SAVER_SETTINGS').catch(() => Linking.openSettings());

/** Si ahora mismo el GPS se apagaría con la pantalla. */
export function useGpsSleeps(): boolean {
  const [on, setOn] = useState(sleeps);
  useEffect(() => {
    const timer = setInterval(() => setOn(sleeps()), LOOK_MS);
    return () => clearInterval(timer);
  }, []);
  return on;
}

export function SaverWarning({
  onDark,
  style,
}: {
  /** Dejar la pantalla casi negra en vez de apagarla. Sin grabar todavía no se puede. */
  onDark?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const k = useT().record.saver;
  return (
    <Card style={[{ padding: space.lg, gap: space.md, borderWidth: 1.5, borderColor: c.warning }, style]}>
      <View accessible style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={28} color={c.warning} mono />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="subheading">{k.title}</Txt>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {k.text} {onDark ? null : k.later}
          </Txt>
        </View>
      </View>
      {onDark ? (
        <View style={{ gap: space.sm }}>
          <Button tight kind="light" title={k.dark} onPress={onDark} />
          <Txt variant="small" muted>
            {k.darkNote}
          </Txt>
        </View>
      ) : null}
      <Button tight kind="secondary" title={k.open} onPress={openSaver} />
    </Card>
  );
}
