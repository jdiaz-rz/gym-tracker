// Un cuerpo pequeño con los músculos de un día encendidos en rojo: en el encabezado de Hoy y en cada día de Semana.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { listExercises } from '@/db/catalog';
import { MUSCLES, type Muscle, zoneOf } from '@/domain/anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW, type FlatSide } from '@/domain/body-2d';
import { type RoutineDay, proposedOption } from '@/domain/routine';
import { space } from '@/theme';
import { Half } from '@/ui/body-flat';
import type { Tones } from '@/ui/rank-colors';

const LIT: Tones = { base: '#9C1C1C', light: '#BC3535', shade: '#6E1212' };
const OFF: Tones = { base: '#2E2E2E', light: '#3D3D3D', shade: '#232323' };

type MuscleOf = Map<string, Muscle>;

/** El músculo principal de cada ejercicio; null mientras carga. */
export function useMuscleOf(): MuscleOf | null {
  const db = useSQLiteContext();
  const [muscles, setMuscles] = useState<MuscleOf | null>(null);
  useEffect(() => {
    let alive = true;
    listExercises(db).then((all) => alive && setMuscles(new Map(all.map((e) => [e.id, e.primaryMuscle]))));
    return () => {
      alive = false;
    };
  }, [db]);
  return muscles;
}

export function musclesOf(day: RoutineDay, muscleOf: MuscleOf | null): Set<Muscle> {
  return new Set(day.exercises.flatMap((e) => muscleOf?.get(proposedOption(e).exerciseId) ?? []));
}

function BodyLit({ side, lit, width }: { side: FlatSide; lit: Set<Muscle>; width: number }) {
  const { x, y, width: w, height: h, axis } = FLAT_VIEW;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, lit.has(m) ? LIT : OFF])) as Record<Muscle, Tones>;
  const half = { drawing: side, colors, plain: OFF, selected: null };
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      <Half {...half} />
      <G transform={`translate(${axis * 2} 0) scale(-1 1)`}>
        <Half {...half} />
      </G>
    </Svg>
  );
}

/** Un lado del cuerpo muy pequeño: a ese tamaño bastan dos colores, y así se dibuja rápido aunque haya muchos. */
function BodySpot({ side, lit, width, tone }: { side: FlatSide; lit: Set<Muscle>; width: number; tone: SpotTone }) {
  const { x, y, width: w, height: h, axis } = FLAT_VIEW;
  const { on, off } = SPOT[tone];
  const shape = (inLit: boolean) =>
    side
      .filter((p) => (p.muscle !== null && lit.has(p.muscle)) === inLit)
      .map((p) => p.d)
      .join('');
  const [gray, red] = [shape(false), shape(true)];
  const half = (
    <>
      {gray ? <Path d={gray} fill={off} /> : null}
      {red ? <Path d={red} fill={on} /> : null}
    </>
  );
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      {half}
      <G transform={`translate(${axis * 2} 0) scale(-1 1)`}>{half}</G>
    </Svg>
  );
}

const SPOT = {
  normal: { on: '#B32424', off: '#3A3A3A' },
  /** Sobre el renglón rojo de hoy. */
  onRed: { on: '#FFFFFF', off: '#5A0E0E' },
  /** Un día de descanso: apenas se ve. */
  rest: { on: '#1F1F1F', off: '#1F1F1F' },
} as const;
type SpotTone = keyof typeof SPOT;

/** De frente y de espalda, juntos. */
export function BodyPair({
  lit,
  width = 24,
  tone = 'normal',
  stacked,
}: {
  lit: Set<Muscle>;
  width?: number;
  tone?: SpotTone;
  /** Uno debajo del otro. */
  stacked?: boolean;
}) {
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? space.sm : 6, pointerEvents: 'none' }}>
      <BodySpot side={FLAT_FRONT} lit={lit} width={width} tone={tone} />
      <BodySpot side={FLAT_BACK} lit={lit} width={width} tone={tone} />
    </View>
  );
}

const WINDOW = { width: 176, height: 236 };
const BODY_WIDTH = 182;

/** El cuerpo del encabezado de Hoy: de frente o de espalda, y de la mitad donde están los músculos del día. */
export function BodyOfDay({ lit }: { lit: Set<Muscle> }) {
  const shown = (side: FlatSide) =>
    new Set(side.flatMap((p) => (p.muscle && lit.has(p.muscle) ? [p.muscle] : []))).size;
  const side = shown(FLAT_BACK) > shown(FLAT_FRONT) ? FLAT_BACK : FLAT_FRONT;
  const legs = [...lit].filter((m) => zoneOf(m) === 'piernas').length > lit.size / 2;
  const height = (BODY_WIDTH * FLAT_VIEW.height) / FLAT_VIEW.width;
  return (
    <View style={{ ...WINDOW, overflow: 'hidden', pointerEvents: 'none' }}>
      <View style={{ marginTop: legs ? WINDOW.height - height + 24 : 0 }}>
        <BodyLit side={side} lit={lit} width={BODY_WIDTH} />
      </View>
    </View>
  );
}
