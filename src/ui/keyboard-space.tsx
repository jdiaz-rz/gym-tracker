// Deja libre el espacio del teclado en toda la app. Android ya no encoge la ventana al abrirlo (la app dibuja de borde
// a borde) y tapaba el campo; al encoger la pantalla, cada lista sube sola hasta el campo que se está llenando.
// En iPhone lo hace cada lista con `automaticallyAdjustKeyboardInsets`.
import { type ReactNode, useEffect, useState } from 'react';
import { Keyboard, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

export function KeyboardSpace({ children }: { children: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listeners = [
      Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height)),
      Keyboard.addListener('keyboardDidHide', () => setKeyboard(0)),
    ];
    return () => listeners.forEach((l) => l.remove());
  }, []);
  // La altura que avisa Android no cuenta la barra de abajo del sistema, que el teclado también tapa.
  const space = keyboard > 0 ? keyboard + insets.bottom : 0;
  return <View style={{ flex: 1, paddingBottom: space, backgroundColor: c.background }}>{children}</View>;
}
