// Piezas del descanso que comparten el panel de la hoja y la barra flotante: −15 y +15, y lo que sigue.
import { Pressable } from 'react-native';

import type { NextSet } from '@/domain/rest';
import { REST_STEP_SEC } from '@/domain/rest';
import { useT } from '@/i18n';
import { radius, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

/** Los rojos de los últimos segundos, encima del rojo de acento. */
export const REST_ALERT = { track: '#5A0E0E', control: '#8F2424', border: '#A33A3A', bar: '#8A1818', text: '#F6DADA' };

export function RestStep({
  sign,
  label,
  alert,
  size,
  onPress,
}: {
  sign: 1 | -1;
  /** Para leerlo en voz alta. */
  label: string;
  /** Sobre el rojo de los últimos segundos. */
  alert?: boolean;
  size: { width: number; height: number };
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        ...size,
        borderRadius: size.height > 44 ? radius.md : radius.sm + 2,
        backgroundColor: alert ? REST_ALERT.control : c.control,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt
        variant={size.width > 60 ? 'subheading' : 'body'}
        style={{ fontWeight: '600', color: alert ? c.onAccent : c.tone('#FFFFFF') }}>
        {`${sign < 0 ? '−' : '+'}${REST_STEP_SEC}`}
      </Txt>
    </Pressable>
  );
}

/** «Sigue: serie 2 de 4, 20 kg», con lo importante resaltado. */
export function NextLine({
  next,
  here,
  load,
  alert,
  center,
}: {
  next: NextSet | null;
  /** Es otra serie del ejercicio que se está viendo: no se repite su nombre. */
  here?: boolean;
  /** Con qué peso, si se sabe. */
  load?: string | null;
  alert?: boolean;
  center?: boolean;
}) {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const color = alert ? REST_ALERT.text : c.textMuted;
  const style = { color, textAlign: center ? ('center' as const) : undefined };
  if (!next) {
    return (
      <Txt variant="small" style={style}>
        {r.allDone}
      </Txt>
    );
  }
  const what = [here ? null : next.exerciseName, r.nextSet(next.set, next.of), here ? load : null];
  return (
    <Txt variant="small" style={style}>
      {r.nextLabel}{' '}
      <Txt variant="small" style={{ fontWeight: '600', color: alert ? c.onAccent : c.tone('#FFFFFF') }}>
        {what.filter(Boolean).join(', ')}
      </Txt>
    </Txt>
  );
}
