// Los botones del descanso fuera de la app. En la pantalla bloqueada y en la isla el iPhone le avisa a la app sin abrirla;
// en el widget de Hoy no le avisa, así que cada botón es un enlace que la abre y dice qué hacer.
import { Linking } from 'react-native';

import type { Dict } from '@/i18n/es';

import { CARDS } from './cards';

/** Los segundos que suma o resta, o `saltar`. */
export type RestButton = '-15' | '15' | 'saltar';

export const restButtons = (t: Dict): { label: string; does: RestButton }[] => [
  { label: '−15 s', does: '-15' },
  { label: '+15 s', does: '15' },
  { label: t.session.rest.skipShort, does: 'saltar' },
];

export const restUrl = (url: string, does: RestButton) => `${url}?descanso=${does}`;

/** Avisa cada vez que se toca uno, desde donde sea. Devuelve cómo dejar de escuchar. */
export function onRestButton(listener: (does: RestButton) => void): () => void {
  if (!CARDS) return () => undefined;
  const link = Linking.addEventListener('url', ({ url }) => {
    const does = /[?&]descanso=(-?15|saltar)\b/.exec(url)?.[1];
    if (does) listener(does as RestButton);
  });
  const card = CARDS.onButton((does) => listener(does as RestButton));
  return () => {
    link.remove();
    card.remove();
  };
}
