// Lo que el iPhone muestra fuera de la app. Aquí no hay nada: en Android lo hace el código propio de `modules/` y en el
// navegador no existe. El de iPhone está en `cards.ios.ts`.
import type { LiveActivityFactory, Widget } from 'expo-widgets';

import type { OutingProps } from './outing-layout';
import type { RestProps } from './rest-layout';
import type { TodayProps } from './today-layout';

export type Cards = {
  /** La carpeta que comparten la app y los widgets, para los dibujos. */
  folder: string;
  rest: LiveActivityFactory<RestProps>;
  outing: LiveActivityFactory<OutingProps>;
  today: Widget<TodayProps>;
};

export const CARDS: Cards | null = null;
