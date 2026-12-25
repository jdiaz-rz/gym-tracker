// El cuerpo en 2D, de frente y de espalda a la vez, como el mapa muscular del diseño.
import { useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, useTapGesture } from 'react-native-gesture-handler';
import Svg, { Circle, G, Path } from 'react-native-svg';

import type { Muscle } from '@/domain/anatomy';
import { FLAT_VIEW, type FlatPiece, type FlatSide, flatMuscleAt } from '@/domain/body-2d';
import type { Spot } from '@/domain/body-spots';
import { space, useTheme } from '@/theme';
import { useFigure } from '@/ui/current-figure';
import type { Tones } from '@/ui/rank-colors';

type Props = {
  colors: Record<Muscle, Tones>;
  /** Lo que no es un músculo: cabeza, manos y pies. */
  plain: Tones;
  selected: Muscle | null;
  onSelect: (muscle: Muscle | null) => void;
  label: string;
};

export function BodyFlat({ colors, plain, selected, onSelect, label }: Props) {
  const figure = useFigure();
  const side = { colors, plain, selected, onSelect };
  return (
    <GestureHandlerRootView
      style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: space.lg, paddingVertical: space.xl }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      <FlatFigure drawing={figure.front} {...side} />
      <FlatFigure drawing={figure.back} {...side} />
    </GestureHandlerRootView>
  );
}

/** Un lado del cuerpo que se puede tocar. Ocupa el sitio que le den. */
export function FlatFigure({
  drawing,
  spots,
  onSelect,
  ...tones
}: {
  drawing: FlatSide;
  /** Puntos en ámbar encima del dibujo. */
  spots?: Spot[];
  /** El músculo tocado y en qué punto del dibujo cayó el dedo. */
  onSelect: (muscle: Muscle | null, x: number, y: number) => void;
} & Omit<Props, 'label' | 'onSelect'>) {
  const { x, y, width, height } = FLAT_VIEW;
  const [size, setSize] = useState({ width: 1, height: 1 });
  // El dibujo cabe entero y centrado: de ahí sale en qué punto suyo cayó el dedo.
  const scale = Math.min(size.width / width, size.height / height);
  const at = (touch: number, box: number, start: number, length: number) =>
    start + length / 2 + (touch - box / 2) / scale;
  const tap = useTapGesture({
    disableReanimated: true,
    maxDistance: 8,
    onActivate: (e) => {
      const [px, py] = [at(e.x, size.width, x, width), at(e.y, size.height, y, height)];
      onSelect(flatMuscleAt(drawing, px, py), px, py);
    },
  });
  return (
    <GestureDetector gesture={tap}>
      <View style={{ flex: 1, maxWidth: 150 }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
        <Svg style={{ pointerEvents: 'none' }} width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`}>
          <FlatDrawing drawing={drawing} {...tones} />
          <Spots spots={spots} />
        </Svg>
      </View>
    </GestureDetector>
  );
}

/** Dónde está una molestia. */
export function Spots({ spots }: { spots?: Spot[] }) {
  const c = useTheme();
  return (spots ?? []).map((s) => (
    <G key={`${s.x}-${s.y}`}>
      <Circle cx={s.x} cy={s.y} r={24} fill={c.warning} fillOpacity={0.28} />
      <Circle cx={s.x} cy={s.y} r={12} fill={c.warning} stroke={c.background} strokeWidth={3} />
    </G>
  ));
}

type Drawing = { drawing: FlatSide } & Omit<Props, 'onSelect' | 'label'>;

export const MIRROR = `translate(${FLAT_VIEW.axis * 2} 0) scale(-1 1)`;

/** El cuerpo entero: su mitad, la misma en espejo y el pelo que no es igual a los dos lados. */
export function FlatDrawing(props: Drawing) {
  return (
    <>
      <Half {...props} />
      <G transform={MIRROR}>
        <Half {...props} />
      </G>
      <Hair pieces={props.drawing.filter((p) => p.hair === 'whole')} color={props.plain.base} />
    </>
  );
}

/** El pelo, un poco más claro que el resto del cuerpo. */
export function Hair({ pieces, color, flat }: { pieces: FlatPiece[]; color: string; flat?: boolean }) {
  return pieces.map(({ d, light }) => (
    <G key={d}>
      <Path d={d} fill={color} />
      {flat ? null : <Path d={d} fill="#FFFFFF" fillOpacity={0.17} />}
      {flat ? null : <Path d={light} fill="#FFFFFF" fillOpacity={0.14} />}
    </G>
  ));
}

function Half({ drawing, colors, plain, selected }: Drawing) {
  const c = useTheme();
  const body = drawing.filter((p) => !p.hair);
  return (
    <>
      {body.map(({ muscle, d, light, shade }) => {
        const tones = muscle ? colors[muscle] : plain;
        return (
          <G key={d}>
            <Path d={d} fill={tones.base} />
            {light ? <Path d={light} fill={tones.light} /> : null}
            {shade ? <Path d={shade} fill={tones.shade} /> : null}
          </G>
        );
      })}
      <Hair pieces={drawing.filter((p) => p.hair === 'half')} color={plain.base} />
      {body.map(({ muscle, d }) =>
        muscle !== null && muscle === selected ? (
          <Path key={d} d={d} fill="none" stroke={c.tone('#FFFFFF')} strokeWidth={2} strokeLinejoin="round" />
        ) : null,
      )}
    </>
  );
}
