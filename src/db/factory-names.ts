// Nombres de fábrica en el idioma de la app. La base guarda siempre los de español; al leerlos se
// cambian por los del idioma actual, salvo los que creó o renombró la persona.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Lang, currentLang } from '@/i18n';
import { type FactoryNames, factory as en } from '@/i18n/en/factory';

import { CATALOG_SEED } from './catalog-seed';
import type { SeedRoutine } from './routine-seed';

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

/** Con qué más se encuentra un ejercicio al buscar: su nombre guardado y los de los demás idiomas. */
export function searchNames(id: string, stored: string): string[] {
  if (!EXERCISES.has(id)) return [];
  return [stored, ...Object.values(FACTORY).flatMap((f) => f.exercises[id] ?? [])];
}

/** Una rutina de ejemplo con su nombre, días y notas en ese idioma. */
export function seedIn(seed: SeedRoutine, lang: Lang): SeedRoutine {
  const tr = (text: string) => FACTORY[lang]?.routine[text] ?? text;
  return {
    ...seed,
    name: tr(seed.name),
    days: seed.days.map((d) => ({
      ...d,
      name: tr(d.name),
      exercises: d.exercises.map((e) => ({ ...e, note: tr(e.note) })),
    })),
  };
}

/** Pasa a ese idioma la rutina que trae una instalación nueva. No usar con una rutina ya en uso. */
export async function translateNewRoutine(db: SQLiteDatabase, routineId: string, lang: Lang): Promise<void> {
  const texts = Object.entries(FACTORY[lang]?.routine ?? {});
  await db.withTransactionAsync(async () => {
    for (const [from, to] of texts) {
      await db.runAsync(`UPDATE routine SET name = ? WHERE id = ? AND name = ?`, to, routineId, from);
      await db.runAsync(`UPDATE routine_day SET name = ? WHERE routine_id = ? AND name = ?`, to, routineId, from);
      await db.runAsync(
        `UPDATE scheduled_exercise SET note = ?
         WHERE note = ? AND routine_day_id IN (SELECT id FROM routine_day WHERE routine_id = ?)`,
        to,
        from,
        routineId,
      );
    }
  });
}
