// El calendario de las salidas de un deporte (`deporte`), por años. Tocar un mes lo abre en Historial.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useT } from '@/i18n';
import { firstOutingDate, listOutings, saveSport } from '@/db/outings';
import { outingMarks } from '@/domain/calendar';
import { outingSport } from '@/domain/sports';
import { OutingLegend } from '@/ui/calendar';
import { setSport, useOutingSport } from '@/ui/current-sport';
import { totalsText } from '@/ui/outing-list';
import { YearCalendar } from '@/ui/year-calendar';

export default function OutingYearScreen() {
  const t = useT();
  const db = useSQLiteContext();
  const { anio, deporte } = useLocalSearchParams<{ anio: string; deporte?: string }>();
  const current = useOutingSport();
  const sport = outingSport(deporte) ?? current;
  const load = useCallback(
    async (from: string, to: string) => {
      const list = await listOutings(db, sport.id, from, to);
      const days = list.map((o) => o.date);
      return { marks: outingMarks(days, from, to), total: totalsText(list, sport, t) };
    },
    [db, sport, t],
  );
  const firstDate = useCallback(() => firstOutingDate(db, sport.id), [db, sport.id]);
  return (
    <>
      <Stack.Screen options={{ title: t.progress.screen.calendar }} />
      <YearCalendar
        past
        initial={anio}
        load={load}
        firstDate={firstDate}
        legend={() => <OutingLegend />}
        onMonth={(mes) => {
          // Se pudo llegar desde otro deporte: el mes abre el historial de este.
          setSport(sport.id);
          saveSport(db, sport.id);
          router.dismissTo({ pathname: '/salidas', params: { mes } });
        }}
      />
    </>
  );
}
