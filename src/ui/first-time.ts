// Si toca mostrar la bienvenida (se mira en la base al abrir la app) y si ya terminó la animación de abrir.
import { useSyncExternalStore } from 'react';

let welcome = false;
let opened = false;
const listeners = new Set<() => void>();

export function setWelcome(pending: boolean): void {
  welcome = pending;
}

export const welcomePending = (): boolean => welcome;

export function setOpened(): void {
  opened = true;
  for (const l of listeners) l();
}

/** La primera pantalla espera a esto para moverse: antes la tapa la animación de abrir. */
export function useOpened(): boolean {
  const read = () => opened;
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    read,
    read,
  );
}
