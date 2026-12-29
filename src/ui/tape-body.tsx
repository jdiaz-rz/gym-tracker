// El cuerpo con una cinta en cada medida escogida, para ver dónde se mide.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { FLAT_VIEW } from '@/domain/body-2d';
import type { MeasureKind } from '@/domain/body-log';
import { FlatDrawing } from '@/ui/body-flat';
import { useFigure, useFigureSex } from '@/ui/current-figure';
import type { Tones } from '@/ui/rank-colors';

const GRAY: Tones = { base: '#5A5A5A', light: '#6F6F6F', shade: '#3F3F3F' };
const COLORS = Object.fromEntries(MUSCLES.map((m) => [m, GRAY])) as Record<Muscle, Tones>;

/** Por dónde pasa la cinta: de dónde a dónde y a qué altura, en el cuadro del cuerpo. */
const TAPES: Record<MeasureKind, readonly [from: number, to: number, y: number]> = {
  cintura: [78, 122, 176],
  pecho: [62, 138, 112],
  brazo: [38, 64, 132],
  cadera: [66, 134, 214],
  muslo: [61, 95, 250],
  pantorrilla: [64, 94, 338],
};
/** El brazo de la mujer es más angosto. */
const WOMAN_ARM = [45, 62, 132] as const;
const WIDTH = 122;

export function TapeBody({ kinds }: { kinds: MeasureKind[] }) {
  const { front } = useFigure();
  const woman = useFigureSex() === 'mujer';
  const { x, y, width, height } = FLAT_VIEW;
  return (
    // Sobre negro también en el tema claro.
    <View style={{ padding: 10, borderRadius: 18, backgroundColor: '#1C1C1C' }}>
      <Svg width={WIDTH} height={(WIDTH * height) / width} viewBox={`${x} ${y} ${width} ${height}`}>
        <FlatDrawing drawing={front} colors={COLORS} plain={GRAY} selected={null} />
        {kinds.map((kind) => {
          const [from, to, at] = woman && kind === 'brazo' ? WOMAN_ARM : TAPES[kind];
          const d = `M${from} ${at}Q${(from + to) / 2} ${at + 9} ${to} ${at}`;
          return [
            <Path key={`${kind}-borde`} d={d} fill="none" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />,
            <Path key={kind} d={d} fill="none" stroke="#C22727" strokeWidth={3.6} strokeLinecap="round" />,
          ];
        })}
      </Svg>
    </View>
  );
}
