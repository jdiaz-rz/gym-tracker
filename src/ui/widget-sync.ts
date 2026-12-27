// Mantiene al día el widget de Hoy: al salir de la app, que es cuando se vuelve a ver, y al abrirla.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { loadWidgetDays } from '@/db/widget';
import { localDate } from '@/domain/logging';
import { widgetContent } from '@/domain/widget';
import { texts } from '@/i18n';

import { TodayWidget } from '../../modules/today-widget';

/** Al abrir se espera un poco, para no frenar la primera pantalla. */
const OPEN_WAIT_MS = 3000;

async function sync(db: SQLiteDatabase): Promise<void> {
  const days = await loadWidgetDays(db, localDate(new Date()));
  TodayWidget?.update(JSON.stringify(widgetContent(days, texts())));
}

export function useWidget() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!TodayWidget) return;
    // Si falla se queda con lo que mostraba: se vuelve a intentar la próxima vez.
    const run = () => void sync(db).catch(() => undefined);
    const wait = setTimeout(run, OPEN_WAIT_MS);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') run();
    });
    return () => {
      clearTimeout(wait);
      watch.remove();
    };
  }, [db]);
}
