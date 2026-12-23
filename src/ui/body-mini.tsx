// Un cuerpo pequeño con los músculos de un día encendidos en rojo: en el encabezado de Hoy y en cada día de Semana.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { G } from 'react-native-svg';

import { listExercises } from '@/db/catalog';
import { MUSCLES, type Muscle, zoneOf } from '@/domain/anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW, type FlatSide } from '@/domain/body-2d';
import { type RoutineDay, proposedOption } from '@/domain/routine';
import { Half } from '@/ui/body-flat';
import type { Tones } from '@/ui/rank-colors';

const LIT: Tones = { base: '#9C1C1C', light: '#BC3535', shade: '#6E1212' };
const OFF: Tones = { base: '#2E2E2E', light: '#3D3D3D', shade: '#232323' };
/** Sobre el renglón rojo de hoy. */
const LIT_ON_RED: Tones = { base: '#FFFFFF', light: '#FFFFFF', shade: '#E8D0D0' };
const OFF_ON_RED: Tones = { base: '#5A0E0E', light: '#651414', shade: '#4C0A0A' };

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

export function BodyMini({
  side,
  lit,
  width,
  onRed = false,
}: {
  side: FlatSide;
  lit: Set<Muscle>;
  width: number;
  onRed?: boolean;
}) {
  const { x, y, width: w, height: h, axis } = FLAT_VIEW;
  const [on, off] = onRed ? [LIT_ON_RED, OFF_ON_RED] : [LIT, OFF];
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, lit.has(m) ? on : off])) as Record<Muscle, Tones>;
  const half = { drawing: side, colors, plain: off, selected: null };
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      <Half {...half} />
      <G transform={`translate(${axis * 2} 0) scale(-1 1)`}>
        <Half {...half} />
      </G>
    </Svg>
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
        <BodyMini side={side} lit={lit} width={BODY_WIDTH} />
      </View>
    </View>
  );
}
