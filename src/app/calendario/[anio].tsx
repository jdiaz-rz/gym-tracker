// El calendario del gimnasio, por años. Tocar un mes lo abre en Progreso.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useT } from '@/i18n';
import { firstTrainingDate, loadCalendar } from '@/db/calendar';
import { shownMarks } from '@/domain/calendar';
import { Legend } from '@/ui/calendar';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Button } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';
import { useToday } from '@/ui/use-today';
import { YearCalendar } from '@/ui/year-calendar';
import { openYear } from '@/ui/year-parts';

export default function YearScreen() {
  const t = useT();
  const k = t.progress.calendar;
  const db = useSQLiteContext();
  const today = useToday();
  const { anio } = useLocalSearchParams<{ anio: string }>();
  const prefs = useCalendarPrefs();
  const load = useCallback(
    async (from: string, to: string) => {
      const d = await loadCalendar(db, from, to, today);
      return { marks: d.marks, total: k.trained(d.trained) };
    },
    [db, today, k],
  );
  const firstDate = useCallback(() => firstTrainingDate(db), [db]);
  return (
    <>
      <Stack.Screen options={{ title: t.progress.screen.calendar }} />
      <YearCalendar
        initial={anio}
        load={load}
        firstDate={firstDate}
        shown={(marks) => shownMarks(marks, prefs.simple)}
        legend={(flat) => <Legend simple={prefs.simple} flat={flat} />}
        options={<SwitchRow title={k.simple} value={prefs.simple} onChange={prefs.chooseSimple} />}
        summary={(year) => <Button kind="secondary" title={t.year.open(year)} onPress={() => openYear(year)} />}
        onMonth={(mes) => router.dismissTo({ pathname: '/progreso', params: { mes, pagina: 'calendario' } })}
      />
    </>
  );
}
