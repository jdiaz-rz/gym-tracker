// El permiso que falta, en memoria: lo mira la pantalla que tapa la app (`consent-gate.tsx`) hasta que la persona responda.
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';
import { Keyboard } from 'react-native';

import { hasConsent, missingConsent } from '@/db/consent';
import type { ConsentId } from '@/domain/privacy';

/** `answer`: lo pidió una pantalla que está por guardar algo de salud, y espera la respuesta. */
export type Asking = {
  id: ConsentId;
  answer?: (yes: boolean) => void;
  /** Se pide desde Ajustes: no hay nada por guardar todavía. */
  asIs?: boolean;
};

let asking: Asking | null = null;
const listeners = new Set<() => void>();

function set(next: Asking | null): void {
  asking = next;
  for (const l of listeners) l();
}

const read = () => asking;
/** Fuera de una pantalla. */
export const askingNow = read;
export const useAsking = (): Asking | null =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    read,
    read,
  );

/** Al abrir la app, al responder y al traer una copia. En una instalación nueva la pregunta sale con «Empezar». */
export async function checkConsent(db: SQLiteDatabase): Promise<void> {
  const id = await missingConsent(db);
  set(id && { id });
}

/** Con el permiso ya dado responde al momento. */
async function ask(db: SQLiteDatabase, id: ConsentId, asIs?: boolean): Promise<boolean> {
  if (await hasConsent(db, id)) return true;
  Keyboard.dismiss();
  return new Promise((resolve) => {
    set({
      id,
      asIs,
      answer: (yes) => {
        set(null);
        resolve(yes);
      },
    });
  });
}

/** Antes de empezar la bienvenida o de traer una copia. */
export const askData = (db: SQLiteDatabase) => ask(db, 'datos');
/** Antes de guardar el peso, una molestia o una indicación. */
export const askHealth = (db: SQLiteDatabase, asIs?: boolean) => ask(db, 'salud', asIs);
