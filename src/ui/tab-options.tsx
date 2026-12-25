// La barra de abajo, igual en Gym y en los demás deportes: icono con su rojo solo en la pestaña abierta.
import type { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type Palette, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

type Options = Extract<ComponentProps<typeof Tabs.Screen>['options'], { title?: string }>;

/** Tapa lo que pasa por debajo de la hora al deslizar. En Hoy sigue el color de su encabezado. */
export function StatusShade({ raised }: { raised?: boolean }) {
  const c = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: top,
        backgroundColor: raised ? c.surface : c.background,
        pointerEvents: 'none',
      }}
    />
  );
}

export function tabBarOptions(c: Palette, bottom: number): Options {
  return {
    headerShown: false,
    // Con el teclado abierto las pestañas solo quitarían espacio.
    tabBarHideOnKeyboard: true,
    tabBarStyle: {
      height: 66 + bottom,
      paddingTop: 6,
      paddingBottom: bottom + 4,
      backgroundColor: c.background,
      borderTopColor: c.line,
    },
  };
}

export function tabOptions(title: string, icon: IconName, c: Palette): Options {
  return {
    title,
    tabBarIcon: ({ focused }) => (
      <Icon name={icon} size={26} mono={!focused} color={focused ? c.tone('#FFFFFF') : c.textFaint} />
    ),
    tabBarLabel: ({ focused }) => (
      <Txt
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={{
          marginTop: 3,
          fontSize: 12,
          lineHeight: 16,
          fontWeight: focused ? '600' : '400',
          color: focused ? c.tone('#FFFFFF') : c.textFaint,
        }}>
        {title}
      </Txt>
    ),
  };
}
