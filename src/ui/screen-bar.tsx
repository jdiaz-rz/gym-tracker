// La hora y la batería de arriba en una pantalla que no sigue el tema: la cámara, el mapa o la pantalla negra. En iPhone lo
// manda la navegación (`barOf`, en `_layout`): por su cuenta tomaría el tema del celular, y con otro en la app no se verían.
import { useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IPHONE } from '@/i18n/device';
import { useTheme } from '@/theme';

type Props = { style?: 'light' | 'dark'; hidden?: boolean };

/** Letra oscura si lo de atrás es claro. */
export const barOf = (light: boolean) => ({ statusBarStyle: light ? 'dark' : 'light' }) as const;

export function ScreenBar(props: Props) {
  return IPHONE ? <IphoneBar {...props} /> : <StatusBar {...props} />;
}

function IphoneBar({ style, hidden = false }: Props) {
  const navigation = useNavigation();
  const { light } = useTheme();
  useLayoutEffect(() => {
    const usual = barOf(light);
    navigation.setOptions({ statusBarStyle: style ?? usual.statusBarStyle, statusBarHidden: hidden });
    return () => navigation.setOptions({ ...usual, statusBarHidden: false });
  }, [navigation, style, hidden, light]);
  return null;
}

/** Franja detrás de la hora, para que lo que se desliza no se mezcle con ella. Va después de la hoja que se desliza. */
export function UnderClock({ color }: { color: string }) {
  const { top } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: color }}
    />
  );
}
