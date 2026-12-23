// El cuerpo en 2D, de frente y de espalda a la vez, como el mapa muscular del diseño.
import { useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, useTapGesture } from 'react-native-gesture-handler';
import Svg, { Circle, G, Path } from 'react-native-svg';

import type { Muscle } from '@/domain/anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW, type FlatSide, flatMuscleAt } from '@/domain/body-2d';
import type { Spot } from '@/domain/body-spots';
import { space, useTheme } from '@/theme';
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
  const side = { colors, plain, selected, onSelect };
  return (
    <GestureHandlerRootView
      style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: space.lg, paddingVertical: space.xl }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      <FlatFigure drawing={FLAT_FRONT} {...side} />
      <FlatFigure drawing={FLAT_BACK} {...side} />
    </GestureHandlerRootView>
  );
}

/** Un lado del cuerpo que se puede tocar. Ocupa el sitio que le den. */
export function FlatFigure({
  drawing,
  spots,
  onSelect,
  ...half
}: {
  drawing: FlatSide;
  /** Puntos en ámbar encima del dibujo. */
  spots?: Spot[];
  /** El músculo tocado y en qué punto del dibujo cayó el dedo. */
  onSelect: (muscle: Muscle | null, x: number, y: number) => void;
} & Omit<Props, 'label' | 'onSelect'>) {
  const { x, y, width, height, axis } = FLAT_VIEW;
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
          <Half drawing={drawing} {...half} />
          <G transform={`translate(${axis * 2} 0) scale(-1 1)`}>
            <Half drawing={drawing} {...half} />
          </G>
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

/** Media figura; la otra es la misma en espejo. */
export function Half({ drawing, colors, plain, selected }: { drawing: FlatSide } & Omit<Props, 'onSelect' | 'label'>) {
  return (
    <>
      {drawing.map(({ muscle, d, light, shade }) => {
        const tones = muscle ? colors[muscle] : plain;
        return (
          <G key={d}>
            <Path d={d} fill={tones.base} />
            {light ? <Path d={light} fill={tones.light} /> : null}
            {shade ? <Path d={shade} fill={tones.shade} /> : null}
          </G>
        );
      })}
      {drawing.map(({ muscle, d }) =>
        muscle !== null && muscle === selected ? (
          <Path key={d} d={d} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="round" />
        ) : null,
      )}
    </>
  );
}
