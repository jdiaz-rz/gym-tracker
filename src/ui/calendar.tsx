// Calendario de entrenamientos: cuadros grandes o pequeños con el color de cada día, la leyenda y el mes con flechas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type CalendarData, loadCalendar } from '@/db/calendar';
import { type CalendarMark, markLabel, monthGrid, monthRange, shiftMonth, shownMarks } from '@/domain/calendar';
import { space, touch, useTheme } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Card, Chip, Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';

/** Tamaño de los cuadritos pequeños del mes. */
export const MONTH_DOT = 20;

/** Qué hace tocar un día; sin esto, abre lo que se entrenó. */
type OnDay = { label: (date: string) => string; open: (date: string) => void };

/** Se puede abrir un día solo si se entrenó. */
const trained = (m: CalendarMark | undefined) => m === 'completo' || m === 'en_parte';

/** Colores de los cuadritos pequeños: a ese tamaño no caben la rayita ni el medio cuadro. */
export function useDotColors(): Record<CalendarMark, string> {
  const c = useTheme();
  return {
    completo: c.accent,
    en_parte: `${c.accent}80`,
    saltado: '#3A3A3A',
    descanso: c.surfaceRaised,
    vacio: c.surface,
  };
}

/**
 * Un día. Cuadrito con número, o sin número si lleva `size` (vista del año); con `dots`, un cuadrito pequeño de color.
 * Con `tappable`, los días entrenados abren lo que se hizo.
 */
export function DayCell({
  date,
  mark,
  today,
  size,
  dots,
  tappable,
  onDay,
}: {
  date: string;
  mark: CalendarMark;
  today: boolean;
  size?: number;
  dots?: boolean;
  tappable?: boolean;
  onDay?: OnDay;
}) {
  const c = useTheme();
  const t = useT();
  const dotColors = useDotColors();
  const small = size !== undefined;
  const fill: Record<CalendarMark, string> = {
    completo: c.accent,
    en_parte: c.surfaceRaised,
    saltado: c.surfaceRaised,
    descanso: c.surfaceRaised,
    vacio: 'transparent',
  };
  const cell = dots ? (
    <View
      style={{
        width: size,
        aspectRatio: 1,
        borderRadius: 3,
        // Los días sin datos van solo con borde: sobre la tarjeta su color no se vería.
        backgroundColor: mark === 'vacio' ? 'transparent' : dotColors[mark],
        borderWidth: today ? 1.5 : mark === 'vacio' ? 1 : 0,
        borderColor: today ? c.text : c.border,
      }}
    />
  ) : (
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
  if (!tappable || !trained(mark)) return cell;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onDay ? onDay.label(date) : t.progress.calendar.see(date)}
      hitSlop={dots ? 6 : 0}
      onPress={() =>
        onDay ? onDay.open(date) : router.push({ pathname: '/historial/[fecha]', params: { fecha: date } })
      }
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

/**
 * Cuadrícula de un mes (lunes a domingo). Sin `size`: cuadros grandes con número que se pueden tocar.
 * Con `dots`: cuadritos pequeños que también se pueden tocar. Con `size` sin `dots`: miniatura de la vista del año.
 */
export function MonthGrid({
  year,
  month,
  marks,
  today,
  size,
  dots,
  onDay,
}: {
  year: number;
  month: number;
  marks: Record<string, CalendarMark>;
  today: string;
  size?: number;
  dots?: boolean;
  onDay?: OnDay;
}) {
  const c = useTheme();
  const t = useT();
  const mini = size !== undefined && !dots;
  const gap = mini ? 2 : dots ? space.sm : space.xs;
  const weeks = monthGrid(year, month);
  return (
    // En pantallas anchas los cuadros no crecen más de lo que se ve en un celular.
    <View
      style={
        size ? { gap, alignSelf: dots ? 'center' : 'auto' } : { gap, width: '100%', maxWidth: 380, alignSelf: 'center' }
      }>
      {mini ? null : (
        <View style={{ flexDirection: 'row', gap }}>
          {t.common.weekdayInitials.map((l, i) => (
            <Txt
              key={i}
              variant="small"
              style={[{ textAlign: 'center', color: c.textFaint }, size ? { width: size } : { flex: 1 }]}>
              {l}
            </Txt>
          ))}
        </View>
      )}
      {(mini ? padTo6(weeks) : weeks).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap }}>
          {week.map((d, i) => (
            <View key={d ?? `x${i}`} style={size ? { width: size, height: size } : { flex: 1 }}>
              {d ? (
                <DayCell
                  date={d}
                  mark={marks[d] ?? 'vacio'}
                  today={d === today}
                  size={size}
                  dots={dots}
                  tappable={!mini}
                  onDay={onDay}
                />
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Legend({ simple, dots }: { simple: boolean; dots?: boolean }) {
  const c = useTheme();
  const t = useT();
  const items: CalendarMark[] = simple ? ['completo', 'descanso'] : ['completo', 'en_parte', 'saltado', 'descanso'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {items.map((m) => (
        <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <DayCell date="" mark={m} today={false} size={dots ? 10 : 12} dots={dots} />
          <Txt variant="small" style={{ color: c.textMuted }}>
            {markLabel(m, simple, t)}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Botón para ver solo entrenado y descanso (sin "en parte" ni "saltado"). */
export function SimpleChip({ simple, onChange }: { simple: boolean; onChange: (v: boolean) => void }) {
  const t = useT();
  return <Chip label={t.progress.calendar.simple} selected={simple} onPress={() => onChange(!simple)} />;
}

/** El nombre del mes con una línea de detalle debajo y las flechas para cambiarlo. */
export function MonthHeader({
  year,
  month,
  detail,
  onMove,
}: {
  year: number;
  month: number;
  detail: string;
  onMove: (delta: number) => void;
}) {
  const c = useTheme();
  const t = useT();
  const arrow = (label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? t.progress.calendar.prevMonth : t.progress.calendar.nextMonth}
      onPress={() => onMove(delta)}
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
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {arrow('‹', -1)}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Txt style={{ fontWeight: '700' }}>
          {t.common.months[month - 1]} {year}
        </Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      {arrow('›', 1)}
    </View>
  );
}

/** El mes en Progreso: flechas, total de días, cuadros grandes o pequeños, colores simples y botón para ver el año. */
export function MonthCalendar({ initial }: { initial?: { year: number; month: number } }) {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const prefs = useCalendarPrefs();
  const today = useToday();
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

  return (
    <Card style={{ padding: space.md, gap: space.md }}>
      <MonthHeader
        year={at.year}
        month={at.month}
        detail={data ? t.progress.calendar.trained(data.trained) : ' '}
        onMove={(delta) => setAt(shiftMonth(at.year, at.month, delta))}
      />
      <MonthGrid
        year={at.year}
        month={at.month}
        marks={shownMarks(data?.marks ?? {}, prefs.simple)}
        today={today}
        size={prefs.dots ? MONTH_DOT : undefined}
        dots={prefs.dots}
      />
      <Legend simple={prefs.simple} dots={prefs.dots} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={t.progress.calendar.big} selected={!prefs.dots} onPress={() => prefs.chooseDots(false)} />
        <Chip label={t.progress.calendar.small} selected={prefs.dots} onPress={() => prefs.chooseDots(true)} />
        <SimpleChip simple={prefs.simple} onChange={prefs.chooseSimple} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/calendario/[anio]', params: { anio: String(at.year) } })}
        style={({ pressed }) => ({ alignSelf: 'flex-start', paddingVertical: space.xs, opacity: pressed ? 0.6 : 1 })}>
        <Txt variant="small" style={{ color: c.text, fontWeight: '700' }}>
          {t.progress.calendar.seeYear}
        </Txt>
      </Pressable>
    </Card>
  );
}
