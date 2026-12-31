// Calendario de entrenamientos: cuadros grandes o pequeños con el color de cada día, la leyenda y el mes con flechas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type CalendarData, loadCalendar } from '@/db/calendar';
import { type CalendarMark, markLabel, monthGrid, monthRange, shiftMonth, shownMarks } from '@/domain/calendar';
import { longDate } from '@/domain/logging';
import { monthKey } from '@/domain/month';
import { space, useTheme } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Card, IconButton, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { LinkRow, SwitchRow } from '@/ui/rows';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

/** Tamaño de los cuadritos pequeños del mes. */
export const MONTH_DOT = 20;
/** Y en la vista del año. */
const MINI_DOT = 11;
/** El número del año, grande. */
export const BIG = { fontSize: 26, lineHeight: 30, letterSpacing: -0.5 };

/** Qué hace tocar un día; sin esto, abre lo que se entrenó. */
type OnDay = { label: (date: string) => string; open: (date: string) => void };

/** Se puede abrir un día solo si se entrenó. */
const trained = (m: CalendarMark | undefined) => m === 'completo' || m === 'en_parte';

/** Colores planos para los cuadritos de los años: tan pequeños no caben la rayita ni el medio cuadro. */
export function useFlatColors(): Record<CalendarMark, string> {
  const c = useTheme();
  return {
    completo: c.accent,
    en_parte: c.tone('#4A2424'),
    saltado: c.tone('#4A4A4A'),
    descanso: c.control,
    vacio: c.surface,
  };
}

/**
 * Un día: cuadro con número o, con `size`, un cuadrito sin número. Con `tappable`, los días entrenados abren lo que
 * se hizo.
 */
export function DayCell({
  date,
  mark,
  today,
  size,
  tappable,
  onDay,
}: {
  date: string;
  mark: CalendarMark;
  today: boolean;
  size?: number;
  tappable?: boolean;
  onDay?: OnDay;
}) {
  const c = useTheme();
  const t = useT();
  const small = size !== undefined;
  const fill: Record<CalendarMark, string> = {
    completo: c.accent,
    en_parte: c.control,
    saltado: c.surfaceRaised,
    descanso: c.control,
    vacio: 'transparent',
  };
  const cell = (
    <View
      style={{
        width: size,
        height: size ?? 42,
        borderRadius: !small ? 12 : size >= 18 ? 6 : size >= 13 ? 4 : 3,
        backgroundColor: fill[mark],
        borderWidth: today ? 2 : mark === 'vacio' ? 1 : 0,
        borderColor: today ? c.text : c.border,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {mark === 'en_parte' ? (
        // En parte: el rojo solo llena lo de abajo.
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: c.light ? '30%' : '50%',
            backgroundColor: c.accent,
          }}
        />
      ) : null}
      {mark === 'saltado' ? (
        <View
          style={{
            position: 'absolute',
            width: '150%',
            height: small ? 1 : 2,
            backgroundColor: c.tone('#6B6B6B'),
            transform: [{ rotate: '-45deg' }],
          }}
        />
      ) : null}
      {small ? null : (
        <Txt
          variant="small"
          style={{
            color:
              mark === 'completo'
                ? c.onAccent
                : today || trained(mark) || mark === 'saltado'
                  ? c.tone('#FFFFFF')
                  : c.textMuted,
            fontWeight: today ? '700' : '400',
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
      accessibilityLabel={onDay ? onDay.label(date) : t.progress.calendar.see(longDate(date, t))}
      hitSlop={small ? 8 : 2}
      onPress={() =>
        onDay ? onDay.open(date) : router.push({ pathname: '/historial/[fecha]', params: { fecha: date } })
      }
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {cell}
    </Pressable>
  );
}

/** Cuadrícula de un mes (lunes a domingo): cuadros grandes con número o, con `size`, cuadritos. */
export function MonthGrid({
  year,
  month,
  marks,
  today,
  size,
  onDay,
}: {
  year: number;
  month: number;
  marks: Record<string, CalendarMark>;
  today: string;
  size?: number;
  onDay?: OnDay;
}) {
  const c = useTheme();
  const t = useT();
  return (
    // En pantallas anchas los cuadros no crecen más de lo que se ve en un celular.
    <View style={{ gap: size ? 10 : 6, width: '100%', maxWidth: 380, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 2 }}>
        {t.common.weekdayInitials.map((l, i) => (
          <Txt key={i} variant="small" style={{ flex: 1, textAlign: 'center', fontSize: 13, color: c.textFaint }}>
            {l}
          </Txt>
        ))}
      </View>
      {monthGrid(year, month).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap: 4 }}>
          {week.map((d, i) => (
            <View key={d ?? `x${i}`} style={{ flex: 1, alignItems: size ? 'center' : 'stretch' }}>
              {d ? (
                <DayCell date={d} mark={marks[d] ?? 'vacio'} today={d === today} size={size} tappable onDay={onDay} />
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Un mes en miniatura para la vista del año. */
export function MiniMonth({
  year,
  month,
  marks,
  today,
}: {
  year: number;
  month: number;
  marks: Record<string, CalendarMark>;
  today: string;
}) {
  return (
    <View style={{ gap: 4 }}>
      {monthGrid(year, month).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map((d, i) => (
            <View key={d ?? `x${i}`} style={{ width: MINI_DOT }}>
              {d ? <DayCell date={d} mark={marks[d] ?? 'vacio'} today={d === today} size={MINI_DOT} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** `flat`: con los colores planos de los años. */
export function Legend({ simple, flat }: { simple: boolean; flat?: boolean }) {
  const t = useT();
  const colors = useFlatColors();
  const items: CalendarMark[] = simple ? ['completo', 'descanso'] : ['completo', 'en_parte', 'saltado', 'descanso'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.sm }}>
      {items.map((m) => (
        <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          {flat ? (
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: colors[m] }} />
          ) : (
            <DayCell date="" mark={m} today={false} size={14} />
          )}
          <Txt variant="small" muted style={{ fontSize: 13 }}>
            {markLabel(m, simple, t)}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** El calendario de las salidas tiene un solo color. */
export function OutingLegend() {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <DayCell date="" mark="completo" today={false} size={14} />
      <Txt variant="small" muted style={{ fontSize: 13 }}>
        {t.sports.history.withOuting}
      </Txt>
    </View>
  );
}

/** Lo que se ve, con una línea de detalle debajo y las flechas a los lados. */
export function PeriodHeader({
  title,
  detail,
  big,
  labels,
  last,
  onMove,
}: {
  title: string;
  detail: string;
  big?: boolean;
  /** Las flechas, para el lector de pantalla: anterior y siguiente. */
  labels: [string, string];
  /** No hay nada después: la flecha de siguiente queda apagada. */
  last?: boolean;
  onMove: (delta: number) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconButton icon="previous" label={labels[0]} onPress={() => onMove(-1)} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Txt accessibilityRole="header" variant={big ? 'number' : 'heading'} style={big ? BIG : null}>
          {title}
        </Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      <IconButton icon="forward" label={labels[1]} disabled={last} onPress={() => onMove(1)} />
    </View>
  );
}

/** El nombre del mes con sus flechas. */
export function MonthHeader({
  year,
  month,
  ...rest
}: {
  year: number;
  month: number;
  detail: string;
  last?: boolean;
  onMove: (delta: number) => void;
}) {
  const t = useT();
  const k = t.progress.calendar;
  return <PeriodHeader title={`${t.common.months[month - 1]} ${year}`} labels={[k.prevMonth, k.nextMonth]} {...rest} />;
}

/** El mes en cuadros grandes o pequeños. */
export function SizeSegments({ dots, onChange }: { dots: boolean; onChange: (dots: boolean) => void }) {
  const k = useT().progress.calendar;
  return (
    <Segments
      options={[
        { value: 'grande', label: k.big },
        { value: 'pequeno', label: k.small },
      ]}
      value={dots ? 'pequeno' : 'grande'}
      onChange={(v) => onChange(v === 'pequeno')}
    />
  );
}

/** El mes en Progreso: flechas, total de días, cuadros grandes o pequeños, colores simples y botón para ver el año. */
export function MonthCalendar({ initial }: { initial?: { year: number; month: number } }) {
  const t = useT();
  const db = useSQLiteContext();
  const prefs = useCalendarPrefs();
  const today = useToday();
  const [at, setAt] = useState(() => initial ?? { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
  const [data, setData] = useState<CalendarData | null>(null);

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const { from, to } = monthRange(at.year, at.month);
      loadCalendar(db, from, to, today)
        .then((d) => alive && setData(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, at, today, fail]),
  );

  const k = t.progress.calendar;
  return (
    <Card style={{ paddingHorizontal: space.md, paddingTop: 14, paddingBottom: space.xs }}>
      <MonthHeader
        year={at.year}
        month={at.month}
        detail={data ? k.trained(data.trained) : ' '}
        onMove={(delta) => setAt(shiftMonth(at.year, at.month, delta))}
      />
      <View style={{ marginTop: 14, marginBottom: 18 }}>
        <MonthGrid
          year={at.year}
          month={at.month}
          marks={shownMarks(data?.marks ?? {}, prefs.simple)}
          today={today}
          size={prefs.dots ? MONTH_DOT : undefined}
        />
      </View>
      <Legend simple={prefs.simple} />
      <View style={{ marginTop: 18, marginBottom: space.xs }}>
        <SizeSegments dots={prefs.dots} onChange={prefs.chooseDots} />
      </View>
      <SwitchRow title={k.simple} value={prefs.simple} onChange={prefs.chooseSimple} />
      {data?.trained ? (
        <LinkRow
          strong
          title={t.month.open(t.common.months[at.month - 1])}
          onPress={() => router.push({ pathname: '/mes/[mes]', params: { mes: monthKey(at.year, at.month) } })}
        />
      ) : null}
      <LinkRow
        strong
        title={k.seeYear}
        onPress={() => router.push({ pathname: '/calendario/[anio]', params: { anio: String(at.year) } })}
      />
    </Card>
  );
}
