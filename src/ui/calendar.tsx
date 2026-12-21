// Calendario de entrenamientos: cuadritos con el color de cada día, la leyenda y el mes con flechas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type CalendarData, loadCalendar } from '@/db/calendar';
import { type CalendarMark, MARK_LABEL, MONTH_LABEL, monthGrid, monthRange, shiftMonth } from '@/domain/calendar';
import { localDate } from '@/domain/logging';
import { space, touch, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';

const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Se puede abrir un día solo si se entrenó. */
const trained = (m: CalendarMark | undefined) => m === 'completo' || m === 'en_parte';

export function daysText(n: number): string {
  return n === 1 ? '1 día entrenado' : `${n} días entrenados`;
}

/** Un cuadrito. Con `size` pequeño (vista del año) no lleva número. */
export function DayCell({
  date,
  mark,
  today,
  size,
}: {
  date: string;
  mark: CalendarMark;
  today: boolean;
  size?: number;
}) {
  const c = useTheme();
  const small = size !== undefined;
  const fill: Record<CalendarMark, string> = {
    completo: c.accent,
    en_parte: c.surfaceRaised,
    saltado: c.surfaceRaised,
    descanso: c.surfaceRaised,
    vacio: 'transparent',
  };
  const cell = (
    <View
      style={{
        width: size,
        aspectRatio: 1,
        borderRadius: small ? 2 : 6,
        backgroundColor: fill[mark],
        borderWidth: today ? (small ? 1 : 2) : mark === 'vacio' ? 1 : 0,
        borderColor: today ? c.text : c.border,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {mark === 'en_parte' ? (
        // En parte: medio cuadrito en rojo.
        <View
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%', backgroundColor: c.accent }}
        />
      ) : null}
      {mark === 'saltado' ? (
        <View
          style={{
            position: 'absolute',
            width: '140%',
            height: small ? 1 : 2,
            backgroundColor: c.textFaint,
            transform: [{ rotate: '-45deg' }],
          }}
        />
      ) : null}
      {small ? null : (
        <Txt
          variant="small"
          style={{
            color: mark === 'completo' ? c.onAccent : mark === 'vacio' ? c.textFaint : c.text,
            fontWeight: today ? '800' : '600',
          }}>
          {Number(date.slice(8))}
        </Txt>
      )}
    </View>
  );
  if (small || !trained(mark)) return cell;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${MARK_LABEL[mark]}, ver el ${date}`}
      onPress={() => router.push({ pathname: '/historial/[fecha]', params: { fecha: date } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {cell}
    </Pressable>
  );
}

/** En la vista del año todos los meses tienen 6 filas, para que queden alineados. */
const padTo6 = (weeks: (string | null)[][]) => [
  ...weeks,
  ...Array.from({ length: 6 - weeks.length }, () => Array<string | null>(7).fill(null)),
];

/** Cuadrícula de un mes (lunes a domingo). */
export function MonthGrid({
  year,
  month,
  marks,
  today,
  size,
}: {
  year: number;
  month: number;
  marks: Record<string, CalendarMark>;
  today: string;
  size?: number;
}) {
  const c = useTheme();
  const gap = size ? 2 : space.xs;
  return (
    // En pantallas anchas no crece más de lo que se ve en un celular.
    <View style={size ? { gap } : { gap, width: '100%', maxWidth: 380, alignSelf: 'center' }}>
      {size ? null : (
        <View style={{ flexDirection: 'row', gap }}>
          {WEEK_LETTERS.map((l, i) => (
            <Txt key={i} variant="small" style={{ flex: 1, textAlign: 'center', color: c.textFaint }}>
              {l}
            </Txt>
          ))}
        </View>
      )}
      {(size ? padTo6(monthGrid(year, month)) : monthGrid(year, month)).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap }}>
          {week.map((d, i) => (
            <View key={d ?? `x${i}`} style={size ? { width: size, height: size } : { flex: 1 }}>
              {d ? <DayCell date={d} mark={marks[d] ?? 'vacio'} today={d === today} size={size} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Legend() {
  const c = useTheme();
  const items: CalendarMark[] = ['completo', 'en_parte', 'saltado', 'descanso'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {items.map((m) => (
        <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <DayCell date="" mark={m} today={false} size={12} />
          <Txt variant="small" style={{ color: c.textMuted }}>
            {MARK_LABEL[m]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** El mes en Progreso: flechas para cambiar de mes, total de días y botón para ver el año. */
export function MonthCalendar({ initial }: { initial?: { year: number; month: number } }) {
  const c = useTheme();
  const db = useSQLiteContext();
  const today = localDate(new Date());
  const [at, setAt] = useState(() => initial ?? { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
  const [data, setData] = useState<CalendarData | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const { from, to } = monthRange(at.year, at.month);
      loadCalendar(db, from, to, today).then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [db, at, today]),
  );

  const arrow = (label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Mes anterior' : 'Mes siguiente'}
      onPress={() => setAt(shiftMonth(at.year, at.month, delta))}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.5 : 1,
      })}>
      <Txt style={{ fontSize: 26, color: c.textMuted }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Card style={{ padding: space.md, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {arrow('‹', -1)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt style={{ fontWeight: '700' }}>
            {MONTH_LABEL[at.month - 1]} {at.year}
          </Txt>
          <Txt variant="small" muted>
            {data ? daysText(data.trained) : ' '}
          </Txt>
        </View>
        {arrow('›', 1)}
      </View>
      <MonthGrid year={at.year} month={at.month} marks={data?.marks ?? {}} today={today} />
      <Legend />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/calendario/[anio]', params: { anio: String(at.year) } })}
        style={({ pressed }) => ({ alignSelf: 'flex-start', paddingVertical: space.xs, opacity: pressed ? 0.6 : 1 })}>
        <Txt variant="small" style={{ color: c.text, fontWeight: '700' }}>
          Ver año ›
        </Txt>
      </Pressable>
    </Card>
  );
}
