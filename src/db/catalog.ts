// Acceso a datos del catálogo: consultas y escrituras de ejercicios y variantes (ADR 0004).
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import {
  type Equipment,
  type Exercise,
  type ExerciseKind,
  type Variant,
  defaultIncrement,
  isAssisted,
} from '@/domain/catalog';
import { type WeightUnit, fromKg, toKg } from '@/domain/units';

import { linkVariants } from './machine-ease';
import { exerciseName, searchNames, variantName } from './factory-names';

type ExerciseRow = {
  id: string;
  name: string;
  aliases: string;
  primary_muscle: string;
  secondary_muscles: string;
  kind: ExerciseKind;
  is_custom: number;
  timed: number;
};

type VariantRow = {
  id: string;
  exercise_id: string;
  name: string;
  equipment: Equipment;
  unit: WeightUnit;
  increment: number;
  is_default: number;
  photo_uri: string | null;
  is_custom: number;
  archived: number;
  dumbbell_pair: number;
  brand: string | null;
  like_id: string | null;
  drawing_id: string | null;
  max_load: number | null;
  /** De su ejercicio. */
  timed: number;
};

const split = (s: string) => (s ? s.split('|') : []);

function toExercise(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    name: exerciseName(r.id, r.name),
    aliases: [...split(r.aliases), ...searchNames(r.id, r.name)],
    primaryMuscle: r.primary_muscle as Muscle,
    secondaryMuscles: split(r.secondary_muscles).filter(isMuscle),
    kind: r.kind,
    isCustom: r.is_custom === 1,
    timed: r.timed === 1,
  };
}

function toVariant(r: VariantRow): Variant {
  return {
    id: r.id,
    exerciseId: r.exercise_id,
    name: variantName(r.id, r.name),
    equipment: r.equipment,
    unit: r.unit,
    increment: r.increment,
    isDefault: r.is_default === 1,
    photoUri: r.photo_uri,
    isCustom: r.is_custom === 1,
    archived: r.archived === 1,
    dumbbellPair: r.dumbbell_pair === 1,
    brand: r.brand,
    like: r.like_id ?? r.id,
    drawing: r.drawing_id,
    maxLoad: r.max_load,
    timed: r.timed === 1,
  };
}

export type ExerciseSummary = Exercise & {
  variantCount: number;
  /** De dónde sale su figura en las listas: la variante por defecto. */
  picture: Pick<Variant, 'like' | 'drawing' | 'equipment'>;
};

export async function listExercises(db: SQLiteDatabase): Promise<ExerciseSummary[]> {
  const [rows, variants] = await Promise.all([
    db.getAllAsync<ExerciseRow>(`SELECT * FROM exercise WHERE archived = 0`),
    db.getAllAsync<Pick<VariantRow, 'id' | 'exercise_id' | 'equipment' | 'like_id' | 'drawing_id'>>(
      `SELECT id, exercise_id, equipment, like_id, drawing_id FROM variant WHERE archived = 0
       ORDER BY is_default DESC, sort_order, created_at`,
    ),
  ]);
  const byExercise = new Map<string, typeof variants>();
  for (const v of variants) byExercise.set(v.exercise_id, [...(byExercise.get(v.exercise_id) ?? []), v]);
  return rows.map((r) => {
    const own = byExercise.get(r.id) ?? [];
    const v = own.at(0);
    return {
      ...toExercise(r),
      variantCount: own.length,
      picture: {
        like: v?.like_id ?? v?.id ?? '',
        drawing: v?.drawing_id ?? null,
        equipment: v?.equipment ?? 'peso_corporal',
      },
    };
  });
}

/** `withArchived` trae también las variantes borradas que tienen series, al final de la lista. */
export async function getExercise(
  db: SQLiteDatabase,
  id: string,
  withArchived = false,
): Promise<{ exercise: Exercise; variants: Variant[]; archived: boolean } | null> {
  const row = await db.getFirstAsync<ExerciseRow & { archived: number }>(`SELECT * FROM exercise WHERE id = ?`, id);
  if (!row) return null;
  const variants = await db.getAllAsync<VariantRow>(
    `SELECT *, ? AS timed FROM variant WHERE exercise_id = ? AND archived <= ? ORDER BY archived, sort_order, created_at`,
    row.timed,
    id,
    withArchived ? 1 : 0,
  );
  return { exercise: toExercise(row), variants: variants.map(toVariant), archived: row.archived === 1 };
}

export type NewVariant = {
  name: string;
  equipment: Equipment;
  unit: WeightUnit;
  brand?: string;
  /** Variante de la que se copia: con el mismo equipo, también su dibujo en 3D, su aumento y con qué se compara. */
  copyOf?: string;
};

export type NewExercise = {
  name: string;
  primaryMuscle: Muscle;
  kind: ExerciseKind;
  /** Se mide por tiempo. Se elige al crearlo y ya no cambia: sus series quedarían sin sentido. */
  timed?: boolean;
  firstVariant: NewVariant;
};

/** Crea un ejercicio personalizado con su primera variante (que queda por defecto). Devuelve su id. */
export async function addExercise(db: SQLiteDatabase, input: NewExercise): Promise<string> {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO exercise (id, name, primary_muscle, kind, timed, is_custom, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)`,
      id,
      input.name.trim(),
      input.primaryMuscle,
      input.kind,
      input.timed ? 1 : 0,
      now,
    );
    await insertVariant(db, id, input.firstVariant, true, 0, now);
  });
  return id;
}

export async function addVariant(db: SQLiteDatabase, exerciseId: string, input: NewVariant): Promise<string> {
  const next = await db.getFirstAsync<{ n: number }>(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM variant WHERE exercise_id = ?`,
    exerciseId,
  );
  return insertVariant(db, exerciseId, input, false, next?.n ?? 0, new Date().toISOString());
}

async function insertVariant(
  db: SQLiteDatabase,
  exerciseId: string,
  v: NewVariant,
  isDefault: boolean,
  sortOrder: number,
  now: string,
): Promise<string> {
  const id = Crypto.randomUUID();
  const source = v.copyOf ? await getVariant(db, v.copyOf) : null;
  const copied = source?.exerciseId === exerciseId && source.equipment === v.equipment ? source : null;
  await db.runAsync(
    `INSERT INTO variant (id, exercise_id, name, equipment, unit, increment, is_default, is_custom, sort_order, created_at,
       dumbbell_pair, brand, like_id, drawing_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
    id,
    exerciseId,
    v.name.trim(),
    v.equipment,
    v.unit,
    copied?.unit === v.unit ? copied.increment : defaultIncrement(v.equipment, v.unit),
    isDefault ? 1 : 0,
    sortOrder,
    now,
    (copied ? copied.dumbbellPair : v.equipment === 'mancuernas') ? 1 : 0,
    v.brand?.trim() || null,
    copied?.like ?? null,
    copied?.drawing ?? null,
  );
  await linkVariants(db);
  return id;
}

/** Cambia la unidad de una variante: recalcula su incremento mínimo (ADR 0003) y pasa su peso máximo a la nueva. */
export async function setVariantUnit(db: SQLiteDatabase, variant: Variant, unit: WeightUnit): Promise<void> {
  await db.runAsync(
    `UPDATE variant SET unit = ?, increment = ?, max_load = ? WHERE id = ?`,
    unit,
    defaultIncrement(variant.equipment, unit),
    variant.maxLoad === null ? null : Math.round(fromKg(toKg(variant.maxLoad, variant.unit), unit)),
    variant.id,
  );
}

export async function setVariantIncrement(db: SQLiteDatabase, variantId: string, increment: number): Promise<void> {
  await db.runAsync(`UPDATE variant SET increment = ? WHERE id = ?`, increment, variantId);
}

/** El peso más alto que trae la máquina, en su unidad; null si no se ha dicho. */
export async function setVariantMax(db: SQLiteDatabase, variantId: string, maxLoad: number | null): Promise<void> {
  await db.runAsync(`UPDATE variant SET max_load = ? WHERE id = ?`, maxLoad, variantId);
}

export async function setVariantDumbbellPair(db: SQLiteDatabase, variantId: string, pair: boolean): Promise<void> {
  await db.runAsync(`UPDATE variant SET dumbbell_pair = ? WHERE id = ?`, pair ? 1 : 0, variantId);
}

export async function setDefaultVariant(db: SQLiteDatabase, exerciseId: string, variantId: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`UPDATE variant SET is_default = (id = ?) WHERE exercise_id = ?`, variantId, exerciseId);
  });
}

/** ¿Esa variante es una máquina asistida (más peso es más ayuda)? */
export async function isAssistedVariant(db: SQLiteDatabase, id: string): Promise<boolean> {
  const variant = await getVariant(db, id);
  return variant !== null && isAssisted(variant);
}

export async function getVariant(db: SQLiteDatabase, id: string): Promise<Variant | null> {
  const row = await db.getFirstAsync<VariantRow>(
    `SELECT v.*, e.timed FROM variant v JOIN exercise e ON e.id = v.exercise_id WHERE v.id = ?`,
    id,
  );
  return row ? toVariant(row) : null;
}
