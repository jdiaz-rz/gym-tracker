// La barra de abajo, igual en Gym y en los demás deportes: icono con su rojo solo en la pestaña abierta.
import type { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';

import type { Palette } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

type Options = Extract<ComponentProps<typeof Tabs.Screen>['options'], { title?: string }>;

export function tabBarOptions(c: Palette, bottom: number): Options {
  return {
    headerShown: false,
    // Con el teclado abierto las pestañas solo quitarían espacio.
    tabBarHideOnKeyboard: true,
    tabBarStyle: {
      height: 66 + bottom,
      paddingTop: 6,
      paddingBottom: bottom + 2,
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
        maxFontSizeMultiplier={1.1}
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
