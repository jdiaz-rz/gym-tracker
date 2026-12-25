// Claro u oscuro: lo que se eligió en Ajustes y, en «Automático», lo que diga el celular. Queda en memoria para todas
// las pantallas.
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';

export const SCHEMES = ['auto', 'claro', 'oscuro'] as const;
export type SchemeChoice = (typeof SCHEMES)[number];
export const SCHEME_KEY = 'theme';

/** Sin haber elegido, oscuro: es como nació la app y así no le cambia a nadie sin pedirlo. */
export const parseScheme = (v: string | null): SchemeChoice => SCHEMES.find((s) => s === v) ?? 'oscuro';

let choice: SchemeChoice = 'oscuro';
let light = false;
const listeners = new Set<() => void>();

function refresh(): void {
  const next = choice === 'claro' || (choice === 'auto' && Appearance.getColorScheme() === 'light');
  if (next === light) return;
  light = next;
  for (const l of listeners) l();
}

Appearance.addChangeListener(refresh);

export const getScheme = (): SchemeChoice => choice;

export function setScheme(next: SchemeChoice): void {
  choice = next;
  // Así las ventanas propias de Android (alertas, calendario) salen del mismo tema.
  if (Platform.OS !== 'web')
    Appearance.setColorScheme(next === 'auto' ? 'unspecified' : next === 'claro' ? 'light' : 'dark');
  refresh();
}

const read = () => light;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useIsLight = (): boolean => useSyncExternalStore(subscribe, read, read);
