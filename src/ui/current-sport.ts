// El deporte que se está viendo. Se lee de la base al abrir la app y queda en memoria para todas las pantallas.
import { useSyncExternalStore } from 'react';

import { OUTING_SPORTS, type SportId, outingSport } from '@/domain/sports';

let current: SportId = 'gym';
const listeners = new Set<() => void>();

export function setSport(sport: SportId): void {
  if (sport === current) return;
  current = sport;
  for (const l of listeners) l();
}

export const currentSport = (): SportId => current;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** La ficha del deporte por salidas que se está viendo (el primero, si se llegó aquí estando en Gym). */
export function useOutingSport() {
  const id = useSyncExternalStore(subscribe, currentSport, currentSport);
  return outingSport(id) ?? OUTING_SPORTS[0];
}
