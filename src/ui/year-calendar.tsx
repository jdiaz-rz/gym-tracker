// Calendario completo: un año por meses, o todos los años en tiras de cuadritos. Sirve para el gimnasio y para las
// salidas; cada pantalla dice de dónde salen los días.
import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { CalendarMark } from '@/domain/calendar';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { MiniMonth, PeriodHeader } from '@/ui/calendar';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';
import { YearStrip } from '@/ui/year-strip';
import { useFail } from '@/ui/use-fail';

type Mode = 'meses' | 'anios';
export type YearDays = { marks: Record<string, CalendarMark>; /** «48 días entrenados». */ total: string };

export function YearCalendar({
  initial,
  load,
  firstDate,
  shown = (marks) => marks,
  legend,
  options,
  past,
  summary,
  onMonth,
}: {
  /** El año con que abre; si no es un número, este. */
  initial: string | undefined;
  /** Los días entre dos fechas. Con `useCallback`, o se cargaría sin parar. */
  load: (from: string, to: string) => Promise<YearDays>;
  /** El primer día con algo guardado. */
  firstDate: () => Promise<string | null>;
  shown?: (marks: Record<string, CalendarMark>) => Record<string, CalendarMark>;
  legend: (flat: boolean) => ReactNode;
  /** Lo que se puede ajustar, debajo de Meses y Años. */
  options?: ReactNode;
  /** Solo hay días hasta hoy: no se avanza a los años que no han llegado. */
  past?: boolean;
  /** Lo que va debajo del año, si tiene días. */
  summary?: (year: number) => ReactNode;
  /** Tocar un mes (AAAA-MM). */
  onMonth: (month: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.calendar;
  const today = useToday();
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(() => Number(initial) || thisYear);
  const [view, setView] = useState<Mode>('meses');
  const [data, setData] = useState<(YearDays & { years: number[] }) | null>(null);
  const marks = shown(data?.marks ?? {});

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (view === 'meses') {
          const d = await load(`${year}-01-01`, `${year}-12-31`);
          if (alive) setData({ ...d, years: [year] });
          return;
        }
        // Todos los años: desde el del primer día guardado hasta este, el más nuevo arriba.
        const first = await firstDate();
        const from = Math.min(first ? Number(first.slice(0, 4)) : thisYear, thisYear);
        const d = await load(`${from}-01-01`, `${thisYear}-12-31`);
        const years = Array.from({ length: thisYear - from + 1 }, (_, i) => thisYear - i);
        if (alive) setData({ ...d, years });
      })().catch(fail);
      return () => {
        alive = false;
      };
    }, [load, firstDate, year, view, thisYear, fail]),
  );

  const show = (v: Mode, at = year) => {
    if (v === view && at === year) return;
    setData(null);
    setView(v);
    setYear(at);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: 18 }}>{t.progress.screen.calendar}</ScreenTitle>
      <Segments
        options={[
          { value: 'meses', label: k.months },
          { value: 'anios', label: k.years },
        ]}
        value={view}
        onChange={(v) => show(v)}
      />
      {options ? (
        <View style={{ marginTop: space.sm, marginBottom: space.md }}>{options}</View>
      ) : (
        <View style={{ height: 18 }} />
      )}

      {view === 'meses' ? (
        <>
          <View style={{ marginHorizontal: -10, marginBottom: space.lg }}>
            <PeriodHeader
              big
              title={String(year)}
              detail={data ? data.total : t.today.screen.loading}
              labels={[k.prevYear, k.nextYear]}
              last={past && year >= thisYear}
              onMove={(delta) => show('meses', year + delta)}
            />
          </View>
          {summary && Object.values(data?.marks ?? {}).some((m) => m === 'completo' || m === 'en_parte') ? (
            <View style={{ marginBottom: space.lg }}>{summary(year)}</View>
          ) : null}
          {legend(false)}
          <View style={{ marginTop: space.xl, gap: 26 }}>
            {[0, 3, 6, 9].map((first) => (
              <View key={first} style={{ flexDirection: 'row', gap: 18 }}>
                {[first + 1, first + 2, first + 3].map((month) => {
                  const name = t.common.months[month - 1];
                  const at = `${year}-${String(month).padStart(2, '0')}`;
                  return (
                    <Pressable
                      key={month}
                      accessibilityRole="button"
                      accessibilityLabel={k.seeMonth(name)}
                      onPress={() => onMonth(at)}
                      style={({ pressed }) => ({ flex: 1, maxWidth: 130, gap: 9, opacity: pressed ? 0.6 : 1 })}>
                      <Txt
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.1}
                        style={{ fontWeight: '600', color: today.startsWith(at) ? c.text : c.textSoft }}>
                        {name}
                      </Txt>
                      <MiniMonth year={year} month={month} marks={marks} today={today} />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <Txt muted style={{ marginBottom: space.lg }}>
            {data ? k.total(data.total) : t.today.screen.loading}
          </Txt>
          {legend(true)}
          {data?.years.map((y) => (
            <YearStrip key={y} year={y} marks={marks} today={today} onPress={() => show('meses', y)} />
          ))}
        </>
      )}
    </ScrollView>
  );
}
