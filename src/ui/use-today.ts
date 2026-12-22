// La fecha de hoy para lo que queda abierto mucho tiempo (las pestañas): cambia sola a medianoche y al volver a la app.
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { localDate } from '@/domain/logging';

/** Avisa al llegar la medianoche y al volver a la app: en segundo plano el celular detiene los relojes. */
export function watchToday(onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(update, midnight.getTime() - now.getTime());
  };
  const update = () => {
    clearTimeout(timer);
    onChange();
    wait();
  };
  wait();
  const app = AppState.addEventListener('change', (s) => {
    if (s === 'active') update();
  });
  return () => {
    clearTimeout(timer);
    app.remove();
  };
}

const today = () => localDate(new Date());

export function useToday(): string {
  return useSyncExternalStore(watchToday, today, today);
}
