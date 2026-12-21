// Idioma de la app: los textos de cada idioma y cuál se usa ahora.
// Las pantallas leen los textos con useT(); lo que corre fuera de React (avisos) usa texts().
import { getLocales } from 'expo-localization';
import { useSyncExternalStore } from 'react';

import { en } from './en';
import { type Dict, es } from './es';

export type Lang = 'es' | 'en';
/** Lo que se guarda en Ajustes: seguir al celular o un idioma fijo. */
export type LangChoice = 'auto' | Lang;

const DICTS: Record<Lang, Dict> = { es, en };
/** Cada idioma con su nombre en ese idioma, para elegirlo. */
export const LANG_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

/** El idioma del celular: español si está en español; cualquier otro, inglés. */
export function deviceLang(): Lang {
  try {
    return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
  } catch {
    return 'es';
  }
}

export function parseLangChoice(value: string | null): LangChoice {
  return value === 'es' || value === 'en' ? value : 'auto';
}

export function resolveLang(choice: LangChoice): Lang {
  return choice === 'auto' ? deviceLang() : choice;
}

let current: Lang = 'es';
const listeners = new Set<() => void>();

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  for (const l of listeners) l();
}

export function currentLang(): Lang {
  return current;
}

/** Textos del idioma actual, para lo que no es una pantalla (notificaciones). */
export function texts(): Dict {
  return DICTS[current];
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Textos del idioma actual; la pantalla se vuelve a dibujar si cambia el idioma. */
export function useT(): Dict {
  return useSyncExternalStore(subscribe, texts, texts);
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, currentLang, currentLang);
}
