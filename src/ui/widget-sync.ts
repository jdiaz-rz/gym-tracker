// Mantiene al día el widget de Hoy: al salir de la app, que es cuando se vuelve a ver, y al abrirla.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState, Image } from 'react-native';

import { loadWidgetDays } from '@/db/widget';
import { FLAT_VIEW } from '@/domain/body-2d';
import { FIGURES } from '@/domain/figures-2d';
import { localDate } from '@/domain/logging';
import { drawingOf } from '@/domain/machine-3d';
import { type WidgetFace, widgetContent } from '@/domain/widget';
import { texts } from '@/i18n';

import { TodayWidget } from '../../modules/today-widget';
import { LIT, OFF } from './body-tones';
import { figureSexNow } from './current-figure';
import { EXERCISE_PICTURES } from './exercise-pictures';

/** Al abrir se espera un poco, para no frenar la primera pantalla. */
const OPEN_WAIT_MS = 3000;

/** Con qué nombre quedó la figura dentro de la app instalada; vacío si no tiene. */
function pictureName(next: WidgetFace['next']): string {
  const source = next?.picture && EXERCISE_PICTURES[drawingOf(next.picture)]?.[figureSexNow()];
  return source ? (Image.resolveAssetSource(source)?.uri ?? '') : '';
}

async function sync(db: SQLiteDatabase): Promise<void> {
  const days = await loadWidgetDays(db, localDate(new Date()));
  const figure = FIGURES[figureSexNow()];
  const content = widgetContent(days, figure, texts());
  TodayWidget?.update(
    JSON.stringify({
      // El widget dibuja el cuerpo por su cuenta, para que siga al tema del celular.
      figure: { front: figure.front, back: figure.back, view: FLAT_VIEW, lit: LIT, dark: OFF.dark, light: OFF.light },
      days: content.days.map((d) => ({ ...d, next: d.next && { ...d.next, picture: pictureName(d.next) } })),
    }),
  );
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
