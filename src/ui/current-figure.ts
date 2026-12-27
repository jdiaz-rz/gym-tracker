// Cuál cuerpo se dibuja, en 2D y en 3D: el de mujer si en el perfil se compara con mujeres; si no, el de hombre.
// Se lee de la base al abrir la app y queda en memoria para todas las pantallas.
import { useSyncExternalStore } from 'react';

import { FIGURES, type Figure } from '@/domain/figures-2d';
import type { Sex } from '@/domain/profile';

let current: Sex = 'hombre';
const listeners = new Set<() => void>();

export function setFigure(sex: Sex | null): void {
  const next = sex ?? 'hombre';
  if (next === current) return;
  current = next;
  for (const l of listeners) l();
}

const read = (): Sex => current;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Fuera de una pantalla. */
export const figureSexNow = read;

export const useFigureSex = (): Sex => useSyncExternalStore(subscribe, read, read);

export const useFigure = (): Figure => FIGURES[useFigureSex()];
