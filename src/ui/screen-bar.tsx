// La hora y la batería de arriba en una pantalla que no sigue el tema: la cámara, el mapa o la pantalla negra. En iPhone lo
// manda la navegación (`barOf`, en `_layout`): por su cuenta tomaría el tema del celular, y con otro en la app no se verían.
import { useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLayoutEffect } from 'react';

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
