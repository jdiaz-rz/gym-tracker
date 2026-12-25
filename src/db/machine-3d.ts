// Ajustes del 3D y su seguro: si el 3D llega a cerrar la app, al volver a abrirla queda apagado solo.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { type Equipment, isMachine, matchesSearch } from '@/domain/catalog';
import { MODELED_VARIANTS } from '@/domain/machine-3d';

import { exerciseName, searchNames, variantName } from './factory-names';
import { getSetting, setSetting } from './settings';

/** Migración 30: el dibujo elegido a mano, si no es el suyo. */
export async function addDrawing(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`ALTER TABLE variant ADD COLUMN drawing_id TEXT`);
}

/** Pone el dibujo de otra variante de fábrica, o vuelve al suyo con null. */
export async function setVariantDrawing(db: SQLiteDatabase, variantId: string, from: string | null): Promise<void> {
  await db.runAsync(`UPDATE variant SET drawing_id = ? WHERE id = ?`, from, variantId);
}

/** Un dibujo para elegir, con el nombre del ejercicio y la variante que lo traen. */
export type Drawing = {
  id: string;
  exerciseId: string;
  exercise: string;
  variant: string;
  muscle: Muscle;
  equipment: Equipment;
  aliases: string[];
};

/** Todos los dibujos, con los más parecidos primero: del mismo ejercicio, del mismo músculo y del mismo tipo. */
export async function listDrawings(
  db: SQLiteDatabase,
  near: { exerciseId: string; muscle: Muscle; equipment: Equipment },
): Promise<Drawing[]> {
  const rows = await db.getAllAsync<{
    id: string;
    exercise_id: string;
    exercise: string;
    variant: string;
    muscle: Muscle;
    equipment: Equipment;
    aliases: string;
  }>(
    `SELECT v.id, v.exercise_id, e.name AS exercise, v.name AS variant, e.primary_muscle AS muscle, v.equipment, e.aliases
     FROM variant v JOIN exercise e ON e.id = v.exercise_id WHERE v.is_custom = 0`,
  );
  const score = (d: Drawing) =>
    (d.exerciseId === near.exerciseId ? 4 : 0) +
    (d.muscle === near.muscle ? 2 : 0) +
    (isMachine(d.equipment) === isMachine(near.equipment) ? 1 : 0);
  return rows
    .filter((r) => MODELED_VARIANTS.includes(r.id))
    .map((r) => ({
      id: r.id,
      exerciseId: r.exercise_id,
      exercise: exerciseName(r.exercise_id, r.exercise),
      variant: variantName(r.id, r.variant),
      muscle: r.muscle,
      equipment: r.equipment,
      aliases: [...r.aliases.split('|'), ...searchNames(r.exercise_id, r.exercise)],
    }))
    .sort((a, b) => score(b) - score(a) || a.exercise.localeCompare(b.exercise, 'es'));
}

export const findDrawings = (all: Drawing[], query: string): Drawing[] =>
  all.filter((d) => matchesSearch({ name: `${d.exercise} ${d.variant}`, aliases: d.aliases }, query));

/** Mostrarlo sin tocar nada, en la ficha y en la hoja de hoy. */
export const OPEN_3D_KEY = 'machine_3d_open';
export const SHEET_3D_KEY = 'machine_3d_sheet';
/** El cuerpo de Progreso. */
export const BODY_3D_KEY = 'body_3d';
/** Vale '1' solo mientras el 3D se está cargando: si la app abre y sigue en '1', se cerró en ese momento. */
const LOADING_3D_KEY = 'machine_3d_loading';

export async function markLoading3D(db: SQLiteDatabase, loading: boolean): Promise<void> {
  await setSetting(db, LOADING_3D_KEY, loading ? '1' : '0');
}

/** Dice si la última vez la app se cerró cargando el 3D; en ese caso lo deja apagado en todas partes. */
export async function recoverFrom3D(db: SQLiteDatabase): Promise<boolean> {
  if ((await getSetting(db, LOADING_3D_KEY)) !== '1') return false;
  await setSetting(db, OPEN_3D_KEY, '0');
  await setSetting(db, SHEET_3D_KEY, '0');
  await setSetting(db, BODY_3D_KEY, '0');
  await markLoading3D(db, false);
  return true;
}
