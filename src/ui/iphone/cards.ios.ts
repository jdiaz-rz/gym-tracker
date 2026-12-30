// Lo que el iPhone muestra fuera de la app: aquí se le entrega cada tarjeta escrita, para que la dibuje sin abrir la app.
import { createLiveActivity, createWidget, widgetsDirectory } from 'expo-widgets';

import type { Cards } from './cards';
import { outingLayout } from './outing-layout';
import { restLayout } from './rest-layout';
import { todayLayout } from './today-layout';

export const CARDS: Cards | null = widgetsDirectory
  ? {
      folder: widgetsDirectory,
      rest: createLiveActivity('Descanso', restLayout),
      outing: createLiveActivity('Salida', outingLayout),
      // El mismo nombre que en `app.json`.
      today: createWidget('Hoy', todayLayout),
    }
  : null;
