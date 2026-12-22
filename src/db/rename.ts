// Cambiar el nombre de un ejercicio o de una variante, también los que trae la app. El historial, los récords,
// las metas y las rutinas usan el id, así que muestran el nombre nuevo.
import type { SQLiteDatabase } from 'expo-sqlite';

import { normalize } from '@/domain/catalog';

import { getExercise, getVariant, listExercises } from './catalog';
import { storedExerciseName, storedVariantName } from './factory-names';

export type RenameResult = 'listo' | 'repetido';

const taken = (others: { id: string; name: string }[], id: string, name: string) =>
  others.some((o) => o.id !== id && normalize(o.name) === normalize(name));

export async function renameExercise(db: SQLiteDatabase, id: string, name: string): Promise<RenameResult> {
  const next = name.trim();
  if (!next) throw new Error('empty name');
  if (taken(await listExercises(db), id, next)) return 'repetido';
  await db.runAsync(`UPDATE exercise SET name = ? WHERE id = ?`, storedExerciseName(id, next), id);
  return 'listo';
}

/** El nombre solo no se puede repetir dentro del mismo ejercicio. */
export async function renameVariant(db: SQLiteDatabase, id: string, name: string): Promise<RenameResult> {
  const next = name.trim();
  if (!next) throw new Error('empty name');
  const variant = await getVariant(db, id);
  const siblings = variant ? ((await getExercise(db, variant.exerciseId))?.variants ?? []) : [];
  if (taken(siblings, id, next)) return 'repetido';
  await db.runAsync(`UPDATE variant SET name = ? WHERE id = ?`, storedVariantName(id, next), id);
  return 'listo';
}
