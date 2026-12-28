// Piezas de lo que midió el reloj: el encabezado con su icono y los números con el suyo.
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import type { Measured } from '@/domain/watch';
import { distanceText } from '@/domain/outings';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { Icon, type IconName } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';

/** El icono, el título y una línea en gris. `children`: a la derecha. */
export function WatchHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Icon name="watch" size={40} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {note ? (
          <Txt variant="small" muted>
            {note}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export type WatchFigure = { icon: IconName; label: string; text: string };

type Values = Partial<Pick<Measured, 'avgBpm' | 'maxBpm' | 'kcal'>> & {
  distanceM?: number | null;
  steps?: number | null;
  cadence?: number | null;
};

/** Los números que sí midió, en su orden. */
export function watchFigures(m: Values, t: Dict): WatchFigure[] {
  const k = t.watch.measured;
  const n = (value: number | null | undefined, unit = '') =>
    value === null || value === undefined ? null : `${value.toLocaleString(t.common.locale)}${unit}`;
  const all: (Omit<WatchFigure, 'text'> & { text: string | null })[] = [
    { icon: 'route', label: k.distance, text: m.distanceM ? distanceText(m.distanceM, t) : null },
    { icon: 'walking', label: k.steps, text: n(m.steps) },
    { icon: 'pace', label: k.cadence, text: n(m.cadence) },
    { icon: 'pulse', label: k.pulse, text: n(m.avgBpm) },
    { icon: 'climb', label: k.max, text: n(m.maxBpm) },
    { icon: 'calories', label: k.calories, text: n(m.kcal, ' kcal') },
  ];
  return all.flatMap((f) => (f.text === null ? [] : [{ ...f, text: f.text }]));
}

/** Hasta tres en una fila; con más, siguen abajo en las mismas columnas. */
export function WatchFigures({ figures, style }: { figures: WatchFigure[]; style?: StyleProp<ViewStyle> }) {
  const rows = figures.length > 3 ? [figures.slice(0, 3), figures.slice(3)] : [figures];
  return (
    <View style={[{ gap: space.md }, style]}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((f) => (
            <View key={f.label} accessible style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name={f.icon} size={20} />
                <Txt variant="small" muted style={{ flexShrink: 1, fontSize: 14 }}>
                  {f.label}
                </Txt>
              </View>
              <Amount text={f.text} size={24} unitSize={14} strong />
            </View>
          ))}
          {r && row.length < 3 ? <View style={{ flex: 3 - row.length }} /> : null}
        </View>
      ))}
    </View>
  );
}

/** El panel de un entreno o una salida con los números del reloj. */
export function WatchCard({
  title,
  note,
  figures,
  style,
  children,
}: {
  title: string;
  note?: string;
  figures: WatchFigure[];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <Card style={[{ padding: space.lg, gap: 14 }, style]}>
      <WatchHead title={title} note={note} />
      {figures.length ? <WatchFigures figures={figures} /> : null}
      {children}
    </Card>
  );
}

/** Una raya entre dos partes del panel. */
export function Rule() {
  const c = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border }} />;
}
