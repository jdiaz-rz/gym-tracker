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
    <Card style={[{ padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: c.warning }, style]}>
      <View accessible style={{ flexDirection: 'row', gap: 14, marginBottom: 6 }}>
        <Icon name="urgent" size={28} color={c.warning} mono />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="subheading">{k.title}</Txt>
          <Txt style={{ color: c.textSoft }}>{onDark ? k.live : k.text}</Txt>
        </View>
      </View>
      {onDark ? (
        <Button tight icon="lock" kind="light" title={k.dark} accessibilityHint={k.darkNote} onPress={onDark} />
      ) : null}
      <Button kind="secondary" title={k.open} onPress={openSaver} />
    </Card>
  );
}
