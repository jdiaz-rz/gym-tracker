// Lo que se está editando en una lista: una tarjeta roja con su panel adentro. Lo demás de la lista se apaga un poco.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { FocusPanelContext, radius, space, useTheme } from '@/theme';

/** Colores de un renglón según si es el abierto o si hay otro abierto. */
export function useRowColors(on: boolean, otherOpen: boolean) {
  const c = useTheme();
  if (on) return { title: c.onAccent, soft: c.onAccentMuted, icon: c.onAccent };
  if (otherOpen) return { title: c.dimmed, soft: c.textFaint, icon: c.textFaint };
  return { title: c.text, soft: c.textMuted, icon: c.text };
}

/** El fondo rojo del renglón abierto. `alone`: ocupa la tarjeta entera; si no, va dentro de una con más renglones. */
export function FocusBox({ on, alone, children }: { on: boolean; alone?: boolean; children: ReactNode }) {
  const c = useTheme();
  return (
    <View
      style={{ borderRadius: on ? (alone ? radius.lg : INNER) : 0, backgroundColor: on ? c.accent : 'transparent' }}>
      {children}
    </View>
  );
}

const INNER = 16;

/** El panel gris de adentro, con lo que se puede cambiar. Sus botones llevan colores propios para que se distingan. */
export function FocusPanel({
  alone,
  gap = space.lg,
  children,
}: {
  alone?: boolean;
  gap?: number;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        margin: space.xs,
        marginTop: 0,
        padding: space.md,
        borderRadius: (alone ? radius.lg : INNER) - space.xs,
        backgroundColor: c.panel,
        gap,
      }}>
      <FocusPanelContext value={true}>{children}</FocusPanelContext>
    </View>
  );
}
