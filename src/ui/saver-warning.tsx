// Al grabar una salida: con el ahorro de batería prendido, el celular apaga el GPS cuando se apaga la pantalla.
import { useEffect, useState } from 'react';
import { Linking, type StyleProp, View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { Warning } from '@/ui/pieces';
import { SmallButton } from '@/ui/primitives';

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

export function SaverWarning({ style }: { style?: StyleProp<ViewStyle> }) {
  const k = useT().record.saver;
  return (
    <View style={[{ gap: space.md }, style]}>
      <Warning>{k.text}</Warning>
      <SmallButton title={k.open} onPress={openSaver} />
    </View>
  );
}
