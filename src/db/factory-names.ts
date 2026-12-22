// Nombres de fábrica en el idioma de la app. La base guarda siempre los de español; al leerlos se
// cambian por los del idioma actual, salvo los que creó o renombró la persona.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Lang, currentLang } from '@/i18n';
import { type FactoryNames, factory as en } from '@/i18n/en/factory';

import { CATALOG_SEED } from './catalog-seed';

/** Los idiomas que no son el de la base. Uno nuevo se agrega aquí. */
const FACTORY: Partial<Record<Lang, FactoryNames>> = { en };

const EXERCISES = new Map(CATALOG_SEED.map((e) => [e.id, e.name]));
const VARIANTS = new Map(CATALOG_SEED.flatMap((e) => e.variants.map((v) => [v.id, v.name] as const)));

export function exerciseName(id: string, stored: string, lang: Lang = currentLang()): string {
  if (EXERCISES.get(id) !== stored) return stored;
  return FACTORY[lang]?.exercises[id]?.[0] ?? stored;
}

export function variantName(id: string, stored: string, lang: Lang = currentLang()): string {
  if (VARIANTS.get(id) !== stored) return stored;
  return FACTORY[lang]?.variants[stored] ?? stored;
}

/** Cómo se llama en la app, en el idioma actual, aunque la persona lo haya renombrado. null si es propio. */
export function originalExerciseName(id: string, lang: Lang = currentLang()): string | null {
  const name = EXERCISES.get(id);
  return name === undefined ? null : exerciseName(id, name, lang);
}

export function originalVariantName(id: string, lang: Lang = currentLang()): string | null {
  const name = VARIANTS.get(id);
  return name === undefined ? null : variantName(id, name, lang);
}

/** Cómo se guarda un nombre escrito por la persona: el de la app vuelve al de español, para que siga al idioma. */
export function storedExerciseName(id: string, shown: string): string {
  return shown === originalExerciseName(id) ? EXERCISES.get(id)! : shown;
}

export function storedVariantName(id: string, shown: string): string {
  return shown === originalVariantName(id) ? VARIANTS.get(id)! : shown;
}

/** Con qué más se encuentra un ejercicio al buscar: su nombre guardado, el original y los de los demás idiomas. */
export function searchNames(id: string, stored: string): string[] {
  const original = EXERCISES.get(id);
  if (original === undefined) return [];
  return [...new Set([stored, original]), ...Object.values(FACTORY).flatMap((f) => f.exercises[id] ?? [])];
}

const COPY_OF = 'Copia de ';

/** Nombre de rutina o de día, o nota: si es uno de los que pone la app, en el idioma actual. */
export function routineText(stored: string, lang: Lang = currentLang()): string {
  const f = FACTORY[lang];
  if (!f) return stored;
  if (stored.startsWith(COPY_OF)) return f.copyOf + routineText(stored.slice(COPY_OF.length), lang);
  return f.routine[stored] ?? stored;
}

/**
 * Lo contrario de routineText: cómo se guarda un texto que se ve en el idioma actual. Los que pone la app
 * se guardan en español para que sigan al idioma; cualquier otro, tal como se escribió.
 */
export function storedText(shown: string, lang: Lang = currentLang()): string {
  const f = FACTORY[lang];
  if (!f) return shown;
  if (shown.startsWith(f.copyOf)) return COPY_OF + storedText(shown.slice(f.copyOf.length), lang);
  return Object.entries(f.routine).find(([, text]) => text === shown)?.[0] ?? shown;
}

/**
 * Pasa a español lo que una versión anterior guardó en inglés al copiar la rutina de ejemplo. Un día suelto
 * que se llame "Legs" pudo escribirlo la persona: los días solo se cambian junto a otros de la de ejemplo.
 */
export async function storeRoutineTextsInSpanish(db: SQLiteDatabase): Promise<void> {
  const routines = await db.getAllAsync<{ id: string; name: string }>(`SELECT id, name FROM routine`);
  for (const r of routines) {
    const name = storedText(r.name, 'en');
    if (name !== r.name) await db.runAsync(`UPDATE routine SET name = ? WHERE id = ?`, name, r.id);
    const days = await db.getAllAsync<{ id: string; name: string }>(
      `SELECT id, name FROM routine_day WHERE routine_id = ?`,
      r.id,
    );
    if (!days.some((d) => d.name === en.routine['Pecho/Espalda'] || d.name === en.routine['Brazo/Hombro'])) continue;
    for (const d of days) {
      await db.runAsync(`UPDATE routine_day SET name = ? WHERE id = ?`, storedText(d.name, 'en'), d.id);
    }
  }
  const notes = await db.getAllAsync<{ note: string }>(`SELECT DISTINCT note FROM scheduled_exercise WHERE note <> ''`);
  for (const { note } of notes) {
    const text = storedText(note, 'en');
    if (text !== note) await db.runAsync(`UPDATE scheduled_exercise SET note = ? WHERE note = ?`, text, note);
  }
}
