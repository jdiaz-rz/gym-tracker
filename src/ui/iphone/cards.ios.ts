// Lo que el iPhone muestra fuera de la app: aquí se le entrega cada tarjeta escrita, para que la dibuje sin abrir la app.
import { addUserInteractionListener, createLiveActivity, createWidget, widgetsDirectory } from 'expo-widgets';
import { Platform } from 'react-native';

import { texts } from '@/i18n';

import type { Cards } from './cards';
import { outingLayout } from './outing-layout';
import { restLayout } from './rest-layout';
import { type Said, space, strong, title, whole } from './pieces';
import { widgetLayout } from './widget-layout';

/** Lo que muestra un widget que se puso antes de abrir la app por primera vez. */
const unopened: Said = {
  folder: '',
  faces: {
    systemSmall: {
      url: 'gym://hoy',
      red: false,
      body: whole(0, [strong('Fortka', 15), space(), title(texts().widget.stale.title, 17, { lines: 3 })]),
    },
  },
};
const first = { said: JSON.stringify(unopened) };

export const CARDS: Cards | null = widgetsDirectory
  ? {
      folder: widgetsDirectory,
      rest: createLiveActivity('Descanso', restLayout),
      outing: createLiveActivity('Salida', outingLayout),
      hasButtons: parseInt(String(Platform.Version), 10) >= 17,
      onButton: (listener) => addUserInteractionListener(({ target }) => listener(target)),
      // Los mismos nombres que en `app.json`.
      widgets: {
        today: createWidget('Hoy', widgetLayout, first),
        week: createWidget('Semana', widgetLayout, first),
        outing: createWidget('TuSalida', widgetLayout, first),
      },
    }
  : null;
