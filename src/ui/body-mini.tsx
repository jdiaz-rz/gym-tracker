// Un cuerpo pequeño con los músculos de un día encendidos en rojo: en el encabezado de Hoy y en cada día de Semana.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { listExercises } from '@/db/catalog';
import { MUSCLES, type Muscle, zoneOf } from '@/domain/anatomy';
import { FLAT_VIEW, type FlatSide } from '@/domain/body-2d';
import type { Spot } from '@/domain/body-spots';
import { type RoutineDay, proposedOption } from '@/domain/routine';
import { space } from '@/theme';
import { FlatDrawing, Hair, MIRROR, Spots } from '@/ui/body-flat';
import { useFigure } from '@/ui/current-figure';
import { ScreenTitle, Txt } from '@/ui/primitives';
import type { Tones } from '@/ui/rank-colors';

export const LIT: Tones = { base: '#9C1C1C', light: '#BC3535', shade: '#6E1212' };
export const OFF: Tones = { base: '#2E2E2E', light: '#3D3D3D', shade: '#232323' };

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

type LitProps = { side: FlatSide; lit: Set<Muscle>; soft?: Set<Muscle>; width: number };

function BodyLit({ side, lit, soft, width }: LitProps) {
  const { x, y, width: w, height: h } = FLAT_VIEW;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, lit.has(m) ? LIT : soft?.has(m) ? SOFT : OFF])) as Record<
    Muscle,
    Tones
  >;
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      <FlatDrawing drawing={side} colors={colors} plain={OFF} selected={null} />
    </Svg>
  );
}

/** Un lado del cuerpo muy pequeño: a ese tamaño bastan dos colores, y así se dibuja rápido aunque haya muchos. */
function BodySpot({
  side,
  lit,
  width,
  tone,
  spots,
}: {
  side: FlatSide;
  lit: Set<Muscle>;
  width: number;
  tone: SpotTone;
  spots?: Spot[];
}) {
  const { x, y, width: w, height: h } = FLAT_VIEW;
  const { on, off } = SPOT[tone];
  const shape = (inLit: boolean) =>
    side
      .filter((p) => !p.hair && (p.muscle !== null && lit.has(p.muscle)) === inLit)
      .map((p) => p.d)
      .join('');
  const [gray, red] = [shape(false), shape(true)];
  const hair = (kind: 'half' | 'whole') => (
    <Hair pieces={side.filter((p) => p.hair === kind)} color={off} flat={tone === 'rest'} />
  );
  const half = (
    <>
      {gray ? <Path d={gray} fill={off} /> : null}
      {red ? <Path d={red} fill={on} /> : null}
      {hair('half')}
    </>
  );
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      {half}
      <G transform={MIRROR}>{half}</G>
      {hair('whole')}
      <Spots spots={spots} />
    </Svg>
  );
}

const SPOT = {
  normal: { on: '#B32424', off: '#3A3A3A' },
  /** Sobre el renglón rojo de hoy. */
  onRed: { on: '#FFFFFF', off: '#5A0E0E' },
  /** Una rutina que no es la activa. */
  quiet: { on: '#8F2020', off: '#333333' },
  /** Un día de descanso: apenas se ve. */
  rest: { on: '#1F1F1F', off: '#1F1F1F' },
  /** Las zonas de Ejercicios: la elegida y las demás. */
  chosen: { on: '#B32424', off: '#333333' },
  plain: { on: '#7A7A7A', off: '#2C2C2C' },
} as const;
type SpotTone = keyof typeof SPOT;

/** Un solo lado. */
export function BodyFigure({
  lit,
  back,
  width,
  tone,
}: {
  lit: Set<Muscle>;
  back?: boolean;
  width: number;
  tone: SpotTone;
}) {
  const figure = useFigure();
  return (
    <View style={{ pointerEvents: 'none' }}>
      <BodySpot side={back ? figure.back : figure.front} lit={lit} width={width} tone={tone} />
    </View>
  );
}

const SHEET = { width: 112, height: 168 };
const SOFT: Tones = { base: '#5C2A2A', light: '#703636', shade: '#431D1D' };

/** El de la ficha de un ejercicio: la mitad donde está su músculo, y los que ayudan en un rojo apagado. */
export function BodyOfExercise({ main, others, small }: { main: Muscle; others: Muscle[]; small?: boolean }) {
  const { front, back, legsUp } = useFigure();
  const has = (side: FlatSide) => side.some((p) => p.muscle === main);
  const side = has(front) && zoneOf(main) !== 'espalda' ? front : has(back) ? back : front;
  const legs = zoneOf(main) === 'piernas';
  const window = small ? { width: 92, height: 124 } : SHEET;
  const height = (window.width * FLAT_VIEW.height) / FLAT_VIEW.width;
  return (
    <View style={{ ...window, overflow: 'hidden', pointerEvents: 'none' }}>
      <View style={{ marginTop: legs ? window.height - height + (legsUp * window.width) / FLAT_VIEW.width : 0 }}>
        <BodyLit side={side} lit={new Set([main])} soft={new Set(others)} width={window.width} />
      </View>
    </View>
  );
}

/** De frente y de espalda, juntos. */
export function BodyPair({
  lit,
  width = 24,
  tone = 'normal',
  stacked,
  spots,
  gap = stacked ? space.sm : 6,
}: {
  lit: Set<Muscle>;
  width?: number;
  tone?: SpotTone;
  gap?: number;
  /** Uno debajo del otro. */
  stacked?: boolean;
  /** Puntos en ámbar: dónde hay una molestia. */
  spots?: Spot[];
}) {
  const { front, back } = useFigure();
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap, pointerEvents: 'none' }}>
      <BodySpot side={front} lit={lit} width={width} tone={tone} spots={spots?.filter((s) => !s.back)} />
      <BodySpot side={back} lit={lit} width={width} tone={tone} spots={spots?.filter((s) => s.back)} />
    </View>
  );
}

/** El título de un día con su cuerpo de frente y de espalda a la derecha. */
export function TitleWithBody({
  title,
  text,
  strong,
  more,
  lit,
  style,
}: {
  title: string;
  text: string;
  /** El texto en blanco, con `more` debajo en gris. */
  strong?: boolean;
  more?: string;
  lit: Set<Muscle>;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md }, style]}>
      <View style={{ flex: 1, gap: 10 }}>
        <ScreenTitle room={200}>{title.replace(/\s*\/\s*/g, '/\n')}</ScreenTitle>
        <View>
          <Txt muted={!strong}>{text}</Txt>
          {more ? <Txt muted>{more}</Txt> : null}
        </View>
      </View>
      <BodyPair lit={lit} width={50} gap={space.sm} />
    </View>
  );
}

const WINDOW = { width: 176, height: 236 };
const BODY_WIDTH = 182;

/** El cuerpo del encabezado de Hoy: de frente o de espalda, y de la mitad donde están los músculos del día. */
export function BodyOfDay({
  lit,
  short,
  legsTop = -148,
}: {
  lit: Set<Muscle>;
  /** Más pequeño y sin los pies. */
  short?: boolean;
  /** Desde dónde se ve en un día de piernas. */
  legsTop?: number;
}) {
  const { front, back, legsUp } = useFigure();
  if (!lit.size) {
    return (
      <View style={{ ...WINDOW, overflow: 'hidden', alignItems: 'center', paddingTop: 34, pointerEvents: 'none' }}>
        <BodyLit side={front} lit={lit} width={150} />
      </View>
    );
  }
  const shown = (side: FlatSide) =>
    new Set(side.flatMap((p) => (p.muscle && lit.has(p.muscle) ? [p.muscle] : []))).size;
  const side = shown(back) > shown(front) ? back : front;
  const legs = [...lit].filter((m) => zoneOf(m) === 'piernas').length > lit.size / 2;
  const height = (BODY_WIDTH * FLAT_VIEW.height) / FLAT_VIEW.width;
  if (short) {
    return (
      <View style={{ ...WINDOW, height: 196, overflow: 'hidden', alignItems: 'center', pointerEvents: 'none' }}>
        <View style={{ marginTop: legs ? legsTop : 0 }}>
          <BodyLit side={side} lit={lit} width={150} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ ...WINDOW, overflow: 'hidden', pointerEvents: 'none' }}>
      <View style={{ marginTop: legs ? WINDOW.height - height + 24 + (legsUp * BODY_WIDTH) / FLAT_VIEW.width : 0 }}>
        <BodyLit side={side} lit={lit} width={BODY_WIDTH} />
      </View>
    </View>
  );
}
