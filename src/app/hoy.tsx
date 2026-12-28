// Entrada desde los widgets: abre Hoy, o el deporte que diga, aunque lo último que se vio fuera otro. `hacer`: lo que
// pide un botón del día saltado, deshacerlo o mover la semana.
import { router, useLocalSearchParams } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { View } from 'react-native';

import { saveSport } from '@/db/outings';
import { loadWeekState, saveWeek } from '@/db/week';
import { localDate } from '@/domain/logging';
import { parseSport } from '@/domain/sports';
import { setMark } from '@/domain/week';
import { useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';

/** El día que se saltó hoy: vuelve a tocar. Devuelve cuál es, si todavía está saltado. */
async function skippedToday(db: SQLiteDatabase, undo: boolean): Promise<string | undefined> {
  const week = (await loadWeekState(db, localDate(new Date())))?.week;
  const id = week?.skippedToday?.id;
  if (week && id && undo) await saveWeek(db, week.weekStart, setMark(week.plan, id, 'normal'));
  return id;
}

export default function FromWidget() {
  const c = useTheme();
  const db = useSQLiteContext();
  const { deporte, hacer } = useLocalSearchParams<{ deporte?: string; hacer?: 'deshacer' | 'mover' }>();
  useEffect(() => {
    const sport = parseSport(deporte ?? null);
    setSport(sport);
    saveSport(db, sport);
    const go = () => router.dismissTo(sport === 'gym' ? '/' : '/registrar');
    if (!hacer) return go();
    skippedToday(db, hacer === 'deshacer')
      .then((dia) => {
        go();
        if (dia && hacer === 'mover') router.push({ pathname: '/cambiar-dia', params: { paso: 'correr', dia } });
      })
      .catch(go);
  }, [db, deporte, hacer]);
  return <View style={{ flex: 1, backgroundColor: c.background }} />;
}
